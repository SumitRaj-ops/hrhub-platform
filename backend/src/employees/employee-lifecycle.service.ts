import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { LifecycleType, Prisma } from '@prisma/client';
import { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLifecycleCaseDto } from './dto/create-lifecycle-case.dto';

const onboardingTasks = [
  ['Collect identity and address documents','Verify required employee identity and address documents.'],
  ['Issue offer and appointment documents','Upload signed offer and appointment documents.'],
  ['Create employee account','Link the employee login account and assign role.'],
  ['Assign department, manager and shift','Confirm reporting line, department and work schedule.'],
  ['Issue assets and access','Record laptop, ID card and required system access.'],
  ['Complete policy acknowledgement','Record acknowledgement of company policies.'],
  ['Complete induction','Record orientation and role induction.'],
];
const exitTasks = [
  ['Record resignation or separation approval','Attach or record the approved separation request.'],
  ['Complete handover','Confirm work, files and responsibilities have been handed over.'],
  ['Recover company assets','Recover and update status of assigned company assets.'],
  ['Revoke system access','Confirm company account and system access are disabled.'],
  ['Review outstanding expenses and advances','Reconcile pending reimbursements, advances and dues.'],
  ['Complete payroll and final settlement review','Review final salary, leave balance and applicable settlement.'],
  ['Issue exit documents','Prepare experience/relieving documents where applicable.'],
];

@Injectable()
export class EmployeeLifecycleService {
  constructor(private readonly prisma: PrismaService) {}

  async list(employeeId?: string) {
    return this.prisma.employeeLifecycleCase.findMany({
      where: employeeId ? { employeeId } : {},
      include: { employee: { select: { id: true, employeeCode: true, firstName: true, lastName: true, employmentStatus: true } }, tasks: { orderBy: { createdAt: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(employeeId: string, dto: CreateLifecycleCaseDto, actor: AuthenticatedUser) {
    const employee = await this.prisma.employee.findUnique({ where: { id: employeeId } });
    if (!employee) throw new NotFoundException('Employee not found');
    const type = dto.type as LifecycleType;
    const open = await this.prisma.employeeLifecycleCase.findFirst({ where: { employeeId: employee.id, type, status: 'OPEN' }, select: { id: true } });
    if (open) throw new ConflictException('An open lifecycle case of this type already exists');
    const templates = type === 'ONBOARDING' ? onboardingTasks : exitTasks;
    return this.prisma.$transaction(async (tx) => {
      const item = await tx.employeeLifecycleCase.create({
        data: {
          employeeId: employee.id, type,
          effectiveDate: dto.effectiveDate ? new Date(dto.effectiveDate) : undefined,
          notes: dto.notes,
          tasks: { create: templates.map(([title, description]) => ({ title, description, isRequired: true })) },
        },
        include: { employee: true, tasks: true },
      });
      await tx.auditLog.create({ data: { actorUserId: actor.userId, action: type + '_LIFECYCLE_CREATED', entityType: 'EmployeeLifecycleCase', entityId: item.id, metadata: { employeeCode: employee.employeeCode } } });
      return item;
    });
  }

  async completeTask(caseId: string, taskId: string, completed: boolean, actor: AuthenticatedUser) {
    const item = await this.prisma.employeeLifecycleCase.findUnique({ where: { id: caseId }, include: { tasks: true, employee: true } });
    if (!item) throw new NotFoundException('Lifecycle case not found');
    if (item.status !== 'OPEN') throw new ConflictException('Lifecycle case is not open');
    const task = item.tasks.find((entry) => entry.id === taskId);
    if (!task) throw new NotFoundException('Lifecycle task not found in this case');
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.employeeLifecycleTask.update({ where: { id: taskId }, data: { completedAt: completed ? new Date() : null, completedById: completed ? actor.userId : null } });
      await tx.auditLog.create({ data: { actorUserId: actor.userId, action: 'LIFECYCLE_TASK_' + (completed ? 'COMPLETED' : 'REOPENED'), entityType: 'EmployeeLifecycleTask', entityId: taskId, metadata: { caseId } } });
      return updated;
    });
  }

  async completeCase(caseId: string, actor: AuthenticatedUser) {
    const item = await this.prisma.employeeLifecycleCase.findUnique({ where: { id: caseId }, include: { tasks: true, employee: true } });
    if (!item) throw new NotFoundException('Lifecycle case not found');
    if (item.status !== 'OPEN') throw new ConflictException('Lifecycle case is not open');
    const pending = item.tasks.filter((task) => task.isRequired && !task.completedAt);
    if (pending.length) throw new ConflictException(pending.length + ' required lifecycle task(s) remain incomplete');
    return this.prisma.$transaction(async (tx) => {
      const completed = await tx.employeeLifecycleCase.update({ where: { id: caseId }, data: { status: 'COMPLETED' }, include: { tasks: true, employee: true } });
      if (item.type === 'EXIT') {
        await tx.employee.update({ where: { id: item.employeeId }, data: { employmentStatus: 'EXITED', dateOfExit: item.effectiveDate ?? new Date() } });
        if (item.employee.userId) {
          await tx.user.update({ where: { id: item.employee.userId }, data: { status: 'DISABLED', tokenVersion: { increment: 1 } } });
          await tx.refreshSession.updateMany({ where: { userId: item.employee.userId, revokedAt: null }, data: { revokedAt: new Date() } });
        }
      }
      await tx.auditLog.create({ data: { actorUserId: actor.userId, action: item.type + '_LIFECYCLE_COMPLETED', entityType: 'EmployeeLifecycleCase', entityId: caseId, metadata: { employeeCode: item.employee.employeeCode } } });
      return completed;
    });
  }
}
