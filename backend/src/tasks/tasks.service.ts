import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskStatusDto } from './dto/update-task-status.dto';

const HR_ROLES = ['Super Admin', 'HR Admin', 'HR Executive'];
const MANAGER_ROLES = ['Department Manager', 'Field Supervisor'];
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
const STATUSES = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETED', 'CANCELLED'];

type TaskScope =
  | { kind: 'all'; where: Prisma.TaskWhereInput }
  | { kind: 'department'; employeeId: string; departmentId: string; where: Prisma.TaskWhereInput }
  | { kind: 'reports'; employeeId: string; where: Prisma.TaskWhereInput };

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  private async managerScope(user: AuthenticatedUser): Promise<TaskScope | null> {
    if (user.roles.some(role => HR_ROLES.includes(role))) {
      return { kind: 'all', where: {} };
    }
    if (!user.roles.some(role => MANAGER_ROLES.includes(role))) return null;

    const employee = await this.prisma.employee.findUnique({
      where: { userId: user.userId },
      select: { id: true, departmentId: true },
    });
    if (!employee) throw new ForbiddenException('Manager employee profile is not linked to this account');

    if (user.roles.includes('Department Manager')) {
      if (!employee.departmentId) throw new ForbiddenException('Department Manager must be assigned to a department');
      return {
        kind: 'department',
        employeeId: employee.id,
        departmentId: employee.departmentId,
        where: { assignedTo: { departmentId: employee.departmentId } },
      };
    }

    return {
      kind: 'reports',
      employeeId: employee.id,
      where: { assignedTo: { managerId: employee.id } },
    };
  }

  private async canManageAssignee(scope: TaskScope, employeeId: string) {
    if (scope.kind === 'all') return true;
    const where: Prisma.EmployeeWhereInput = { id: employeeId };
    if (scope.kind === 'department') where.departmentId = scope.departmentId;
    if (scope.kind === 'reports') where.managerId = scope.employeeId;
    const employee = await this.prisma.employee.findFirst({ where, select: { id: true } });
    return Boolean(employee);
  }

  async list(user: AuthenticatedUser) {
    const scope = await this.managerScope(user);
    if (!scope) {
      const employee = await this.prisma.employee.findUnique({
        where: { userId: user.userId }, select: { id: true },
      });
      if (!employee) throw new ForbiddenException('Employee profile is not linked to this account');
      return this.prisma.task.findMany({
        where: { assignedToId: employee.id },
        include: {
          assignedTo: { select: { id: true, employeeCode: true, firstName: true, lastName: true, department: { select: { name: true } } } },
          createdBy: { select: { id: true, email: true } },
          activities: { orderBy: { createdAt: 'desc' }, take: 5 },
        },
        orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
      });
    }

    return this.prisma.task.findMany({
      where: scope.where,
      include: {
        assignedTo: { select: { id: true, employeeCode: true, firstName: true, lastName: true, department: { select: { name: true } } } },
        createdBy: { select: { id: true, email: true } },
        activities: { orderBy: { createdAt: 'desc' }, take: 5 },
      },
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async create(dto: CreateTaskDto, actor: AuthenticatedUser) {
    const priority = dto.priority ?? 'MEDIUM';
    if (!PRIORITIES.includes(priority)) throw new BadRequestException('Invalid task priority');

    const scope = await this.managerScope(actor);
    if (!scope) throw new ForbiddenException('You do not have permission to assign tasks');
    const canAssign = await this.canManageAssignee(scope, dto.assignedToId);
    if (!canAssign) throw new ForbiddenException('You can only assign tasks within your authorized team or department');

    const employee = await this.prisma.employee.findUnique({
      where: { id: dto.assignedToId },
      select: { id: true, employmentStatus: true, userId: true },
    });
    if (!employee || employee.employmentStatus === 'EXITED') throw new BadRequestException('Assigned employee is unavailable');

    return this.prisma.$transaction(async tx => {
      const task = await tx.task.create({ data: {
        title: dto.title.trim(),
        description: dto.description?.trim(),
        assignedToId: dto.assignedToId,
        createdById: actor.userId,
        priority,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
      }});
      await tx.taskActivity.create({ data: { taskId: task.id, actorId: actor.userId, action: 'TASK_CREATED', note: 'Task assigned' } });
      await tx.auditLog.create({ data: { actorUserId: actor.userId, action: 'TASK_CREATED', entityType: 'Task', entityId: task.id, metadata: { priority, assignedToId: dto.assignedToId } } });
      if (employee.userId) {
        await tx.notification.create({
          data: {
            userId: employee.userId,
            title: 'New task assigned',
            message: `You have been assigned a task: ${dto.title.trim()}.`,
            type: 'TASK',
            link: '/tasks',
          },
        });
      }
      return task;
    });
  }

  async updateStatus(id: string, dto: UpdateTaskStatusDto, actor: AuthenticatedUser) {
    if (!STATUSES.includes(dto.status)) throw new BadRequestException('Invalid task status');

    return this.prisma.$transaction(async tx => {
      const task = await tx.task.findUnique({
        where: { id },
        include: { assignedTo: { select: { id: true, userId: true, departmentId: true, managerId: true } } },
      });
      if (!task) throw new NotFoundException('Task not found');

      const scope = await this.managerScope(actor);
      const isAssignee = task.assignedTo.userId === actor.userId;
      const isAuthorizedManager = scope
        ? await this.canManageAssignee(scope, task.assignedTo.id)
        : false;
      if (!isAssignee && !isAuthorizedManager) {
        throw new ForbiddenException('You can only update tasks assigned to you or within your authorized team');
      }
      if (!isAssignee && dto.status === 'CANCELLED' && scope?.kind !== 'all') {
        throw new ForbiddenException('Only HR administrators can cancel tasks');
      }

      const updated = await tx.task.update({ where: { id }, data: { status: dto.status } });
      await tx.taskActivity.create({ data: {
        taskId: id, actorId: actor.userId, action: 'STATUS_CHANGED',
        note: dto.note?.trim() || (task.status + ' -> ' + dto.status),
      }});
      await tx.auditLog.create({ data: {
        actorUserId: actor.userId, action: 'TASK_STATUS_UPDATED', entityType: 'Task', entityId: id,
        metadata: { from: task.status, to: dto.status },
      }});
      const recipientUserId = isAssignee ? task.createdById : task.assignedTo.userId;
      if (recipientUserId && recipientUserId !== actor.userId) {
        await tx.notification.create({
          data: {
            userId: recipientUserId,
            title: 'Task status updated',
            message: 'Task "' + task.title + '" changed from ' + task.status.replace('_', ' ') + ' to ' + dto.status.replace('_', ' ') + '.',
            type: 'TASK',
            link: '/tasks',
          },
        });
      }
      return updated;
    });
  }
}
