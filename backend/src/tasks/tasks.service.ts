import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskStatusDto } from './dto/update-task-status.dto';

const HR_ROLES = ['Super Admin', 'HR Admin', 'HR Executive', 'Department Manager', 'Field Supervisor'];
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
const STATUSES = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETED', 'CANCELLED'];

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user: AuthenticatedUser) {
    const isManager = user.roles.some(role => HR_ROLES.includes(role));
    const employee = await this.prisma.employee.findUnique({ where: { userId: user.userId }, select: { id: true } });
    if (!isManager && !employee) throw new ForbiddenException('Employee profile is not linked to this account');
    return this.prisma.task.findMany({
      where: isManager ? undefined : { assignedToId: employee!.id },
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
    const employee = await this.prisma.employee.findUnique({
      where: { id: dto.assignedToId },
      select: { id: true, employmentStatus: true },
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
      return task;
    });
  }

  async updateStatus(id: string, dto: UpdateTaskStatusDto, actor: AuthenticatedUser) {
    if (!STATUSES.includes(dto.status)) throw new BadRequestException('Invalid task status');
    return this.prisma.$transaction(async tx => {
      const task = await tx.task.findUnique({
        where: { id },
        include: { assignedTo: { select: { userId: true } } },
      });
      if (!task) throw new NotFoundException('Task not found');
      const isManager = actor.roles.some(role => HR_ROLES.includes(role));
      const isAssignee = task.assignedTo.userId === actor.userId;
      if (!isManager && !isAssignee) throw new ForbiddenException('You can only update tasks assigned to you');
      if (!isManager && dto.status === 'CANCELLED') throw new ForbiddenException('Only managers can cancel tasks');
      const updated = await tx.task.update({ where: { id }, data: { status: dto.status } });
      await tx.taskActivity.create({ data: {
        taskId: id, actorId: actor.userId, action: 'STATUS_CHANGED',
        note: dto.note?.trim() || (task.status + ' -> ' + dto.status),
      }});
      await tx.auditLog.create({ data: {
        actorUserId: actor.userId, action: 'TASK_STATUS_UPDATED', entityType: 'Task', entityId: id,
        metadata: { from: task.status, to: dto.status },
      }});
      return updated;
    });
  }
}
