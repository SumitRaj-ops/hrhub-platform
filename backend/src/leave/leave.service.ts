import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { LeaveStatus, Prisma } from '@prisma/client';
import { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { ApplyLeaveDto } from './dto/apply-leave.dto';
import { DecideLeaveDto } from './dto/decide-leave.dto';
import { CreateHolidayDto } from './dto/create-holiday.dto';

@Injectable()
export class LeaveService {
  constructor(private readonly prisma: PrismaService) {}

  private dateOnly(value: string): Date {
    return new Date(value.slice(0, 10) + 'T00:00:00.000Z');
  }

  private async employeeFor(userId: string) {
    const employee = await this.prisma.employee.findUnique({
      where: { userId },
      select: { id: true, employeeCode: true, managerId: true },
    });
    if (!employee) throw new NotFoundException('Employee profile is not linked to this account');
    return employee;
  }

  private async countLeaveDays(start: Date, end: Date, leaveType: string) {
    const [policy, calendar, holidays] = await Promise.all([
      this.prisma.leavePolicy.findUnique({ where: { leaveType: leaveType as any } }),
      this.prisma.leaveCalendarSettings.upsert({ where: { id: 'default' }, create: { id: 'default' }, update: {} }),
      this.prisma.holiday.findMany({ where: { holidayDate: { gte: start, lte: end }, isOptional: false }, select: { holidayDate: true } }),
    ]);
    const weeklyOffs = new Set(calendar.weeklyOffDays);
    const holidayKeys = new Set(holidays.map((h) => h.holidayDate.toISOString().slice(0,10)));
    let days = 0;
    for (let cursor = new Date(start); cursor <= end; cursor.setUTCDate(cursor.getUTCDate() + 1)) {
      const isWeeklyOff = weeklyOffs.has(cursor.getUTCDay());
      const isHoliday = holidayKeys.has(cursor.toISOString().slice(0,10));
      if ((policy?.includeWeeklyOffs || !isWeeklyOff) && (policy?.includeHolidays || !isHoliday)) days += 1;
    }
    return { days, policy };
  }

  private async availableLeaveBalance(employeeId: string, leaveType: string, policy: any, year: number) {
    const previous = await this.prisma.leaveBalance.findUnique({ where: { employeeId_leaveType_year: { employeeId, leaveType: leaveType as any, year: year - 1 } } });
    const previousPolicy = await this.prisma.leavePolicy.findUnique({ where: { leaveType: leaveType as any } });
    const carry = Math.min(Math.max(0, (previous?.openingBalance ?? 0) + (previous?.carriedForward ?? 0) + (previous?.accrued ?? 0) + (previous?.adjustments ?? 0) - (previous?.used ?? 0)), previousPolicy?.carryForwardLimit ?? 0);
    const employee = await this.prisma.employee.findUnique({ where: { id: employeeId }, select: { dateOfJoining: true } });
    const now = new Date();
    const currentYear = now.getUTCFullYear();
    // Accrual is calculated against the requested balance year, not blindly
    // against the current month. Past years are fully elapsed; future years
    // must not receive advance accrual.
    const elapsedMonthsInYear = year < currentYear ? 12 : year > currentYear ? 0 : now.getUTCMonth() + 1;
    const joiningYear = employee?.dateOfJoining?.getUTCFullYear();
    const joiningMonth = employee?.dateOfJoining?.getUTCMonth() ?? 0;
    const monthCount = joiningYear === undefined
      ? elapsedMonthsInYear
      : joiningYear > year
        ? 0
        : joiningYear < year
          ? elapsedMonthsInYear
          : Math.max(0, elapsedMonthsInYear - joiningMonth);
    const accrued = policy.accrualMethod === 'ANNUAL' ? (monthCount >= 12 ? policy.annualEntitlement : 0) : policy.annualEntitlement * monthCount / 12;
    const row = await this.prisma.leaveBalance.upsert({
      where: { employeeId_leaveType_year: { employeeId, leaveType: leaveType as any, year } },
      create: { employeeId, leaveType: leaveType as any, year, carriedForward: carry, accrued },
      update: { accrued },
    });
    return row.openingBalance + row.carriedForward + row.accrued + row.adjustments - row.used;
  }

  private async consumeCompOff(tx: Prisma.TransactionClient, employeeId: string, totalDays: number, endDate: Date) {
    const policy = await tx.attendancePolicy.upsert({ where: { id: 'default' }, create: { id: 'default' }, update: {} });
    const requiredMinutes = Math.ceil(totalDays * policy.standardWorkMinutes);
    const credits = await tx.compOffCredit.findMany({
      where: { employeeId, status: 'AVAILABLE', usedAt: null, expiresAt: { gte: endDate } },
      orderBy: [{ expiresAt: 'asc' }, { createdAt: 'asc' }],
    });
    let remaining = requiredMinutes;
    const selected: Array<{ id: string; minutes: number }> = [];
    for (const credit of credits) {
      if (remaining <= 0) break;
      const take = Math.min(credit.remainingMinutes, remaining);
      selected.push({ id: credit.id, minutes: take });
      remaining -= take;
    }
    if (remaining > 0) throw new BadRequestException('Insufficient comp-off credit. Required: ' + requiredMinutes + ' minutes.');
    for (const item of selected) {
      const changed = await tx.compOffCredit.updateMany({
        where: { id: item.id, status: 'AVAILABLE', usedAt: null, expiresAt: { gte: endDate }, remainingMinutes: { gte: item.minutes } },
        data: { remainingMinutes: { decrement: item.minutes } },
      });
      if (changed.count !== 1) throw new ConflictException('Comp-off credit changed while processing; please retry.');
      await tx.compOffCredit.updateMany({ where: { id: item.id, remainingMinutes: 0 }, data: { status: 'USED', usedAt: new Date() } });
    }
  }

  async apply(dto: ApplyLeaveDto, actor: AuthenticatedUser) {
    const employee = await this.employeeFor(actor.userId);
    const startDate = this.dateOnly(dto.startDate);
    const endDate = this.dateOnly(dto.endDate);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate < startDate) {
      throw new BadRequestException('End date must be on or after start date');
    }
    const today = this.dateOnly(new Date().toISOString());
    if (startDate < today) throw new BadRequestException('Leave cannot start in the past');
    if (startDate.getUTCFullYear() !== endDate.getUTCFullYear()) throw new BadRequestException('Please submit separate leave requests for each calendar year');
    const isHalfDay = dto.isHalfDay === true;
    if (isHalfDay && startDate.getTime() !== endDate.getTime()) throw new BadRequestException('Half-day leave must be for a single date');
    const counted = await this.countLeaveDays(startDate, endDate, dto.leaveType);
    const totalDays = isHalfDay ? (counted.days > 0 ? 0.5 : 0) : counted.days;
    if (totalDays <= 0) throw new BadRequestException('Selected dates contain only weekly offs or holidays');
    if (totalDays > 90) throw new BadRequestException('A single leave request cannot exceed 90 working days');
    if (dto.leaveType === 'COMP_OFF') {
      const policy = await this.prisma.attendancePolicy.upsert({ where: { id: 'default' }, create: { id: 'default' }, update: {} });
      const requiredMinutes = Math.ceil(totalDays * policy.standardWorkMinutes);
      const credits = await this.prisma.compOffCredit.aggregate({
        where: { employeeId: employee.id, status: 'AVAILABLE', usedAt: null, expiresAt: { gte: endDate } },
        _sum: { remainingMinutes: true },
      });
      if ((credits._sum.remainingMinutes ?? 0) < requiredMinutes) throw new BadRequestException('Insufficient available comp-off credit for the selected dates.');
    }
    if (dto.leaveType !== 'UNPAID' && dto.leaveType !== 'COMP_OFF' && counted.policy?.isActive) {
      const available = await this.availableLeaveBalance(employee.id, dto.leaveType, counted.policy, startDate.getUTCFullYear());
      if (!counted.policy.allowNegativeBalance && available < totalDays) {
        throw new BadRequestException(`Insufficient ${dto.leaveType} balance. Available: ${available.toFixed(2)} day(s).`);
      }
    }

    const overlapping = await this.prisma.leaveRequest.findFirst({
      where: {
        employeeId: employee.id,
        status: { in: [LeaveStatus.PENDING, LeaveStatus.APPROVED] },
        startDate: { lte: endDate },
        endDate: { gte: startDate },
      },
      select: { id: true },
    });
    if (overlapping) throw new ConflictException('You already have a pending or approved leave during these dates');

    const autoApprove = counted.policy?.isActive === true && counted.policy.requiresApproval === false;
    return this.prisma.$transaction(async (tx) => {
      const request = await tx.leaveRequest.create({
        data: { employeeId: employee.id, leaveType: dto.leaveType, startDate, endDate, totalDays, isHalfDay, reason: dto.reason, status: autoApprove ? LeaveStatus.APPROVED : LeaveStatus.PENDING, currentApprovalStage: autoApprove ? 'COMPLETED' : (employee.managerId ? 'MANAGER' : 'HR'), decidedAt: autoApprove ? new Date() : undefined },
      });
      if (!autoApprove) {
        await tx.leaveApprovalStep.create({data:{
          requestId: request.id,
          stage: employee.managerId ? 'MANAGER' : 'HR',
          sequence: 1,
          status: 'PENDING',
        }});
      }
      await tx.auditLog.create({
        data: { actorUserId: actor.userId, action: autoApprove ? 'LEAVE_AUTO_APPROVED' : 'LEAVE_APPLIED', entityType: 'LeaveRequest', entityId: request.id, metadata: { leaveType: dto.leaveType, totalDays, isHalfDay } },
      });
      if (autoApprove && dto.leaveType === 'COMP_OFF') {
        await this.consumeCompOff(tx, employee.id, totalDays, endDate);
      }
      if (autoApprove && dto.leaveType !== 'UNPAID' && dto.leaveType !== 'COMP_OFF') {
        await tx.leaveBalance.upsert({
          where: { employeeId_leaveType_year: { employeeId: employee.id, leaveType: dto.leaveType, year: startDate.getUTCFullYear() } },
          create: { employeeId: employee.id, leaveType: dto.leaveType, year: startDate.getUTCFullYear(), used: totalDays },
          update: { used: { increment: totalDays } },
        });
      }
      if (employee.managerId) {
        const manager = await tx.employee.findUnique({ where: { id: employee.managerId }, select: { userId: true } });
        if (manager?.userId) {
          await tx.notification.create({
            data: {
              userId: manager.userId,
              title: 'New leave request',
              message: `A team member submitted a ${dto.leaveType} leave request for ${totalDays} day(s).`,
              type: 'LEAVE',
              link: '/leave',
            },
          });
        }
      }
      return request;
    });
  }

  async myRequests(actor: AuthenticatedUser) {
    const employee = await this.employeeFor(actor.userId);
    return this.prisma.leaveRequest.findMany({
      where: { employeeId: employee.id },
      orderBy: { createdAt: 'desc' },
    });
  }

  async cancel(id: string, actor: AuthenticatedUser) {
    const employee = await this.employeeFor(actor.userId);
    const request = await this.prisma.leaveRequest.findUnique({ where: { id } });
    if (!request || request.employeeId !== employee.id) throw new NotFoundException('Leave request not found');
    if (request.status !== LeaveStatus.PENDING) throw new ConflictException('Only pending leave requests can be cancelled');
    return this.prisma.$transaction(async (tx) => {
      const changed = await tx.leaveRequest.updateMany({ where: { id, employeeId: employee.id, status: LeaveStatus.PENDING }, data: { status: LeaveStatus.CANCELLED } });
      if (changed.count !== 1) throw new ConflictException('Leave request status changed; refresh and try again');
      const updated = await tx.leaveRequest.findUniqueOrThrow({ where: { id } });
      await tx.auditLog.create({ data: { actorUserId: actor.userId, action: 'LEAVE_CANCELLED', entityType: 'LeaveRequest', entityId: id } });
      if (employee.managerId) {
        const manager = await tx.employee.findUnique({ where: { id: employee.managerId }, select: { userId: true } });
        if (manager?.userId && manager.userId !== actor.userId) {
          await tx.notification.create({
            data: {
              userId: manager.userId,
              title: 'Leave request cancelled',
              message: 'A team member cancelled a pending leave request.',
              type: 'LEAVE',
              link: '/leave',
            },
          });
        }
      }
      return updated;
    });
  }

  async pending(actor: AuthenticatedUser) {
    const isHr = actor.roles.some((role) => ['Super Admin', 'HR Admin', 'HR Executive'].includes(role));
    if (isHr) {
      return this.prisma.leaveRequest.findMany({
        where: { status: LeaveStatus.PENDING, currentApprovalStage: 'HR' },
        include: { employee: { select: { id: true, employeeCode: true, firstName: true, lastName: true, department: { select: { name: true } } } } },
        orderBy: { createdAt: 'asc' },
      });
    }
    if (!actor.roles.includes('Department Manager') && !actor.roles.includes('Field Supervisor')) {
      throw new ForbiddenException('You are not allowed to review leave requests');
    }
    const manager = await this.employeeFor(actor.userId);
    return this.prisma.leaveRequest.findMany({
      where: { status: LeaveStatus.PENDING, currentApprovalStage: 'MANAGER', employee: { managerId: manager.id } },
      include: { employee: { select: { id: true, employeeCode: true, firstName: true, lastName: true, department: { select: { name: true } } } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  async decide(id: string, dto: DecideLeaveDto, actor: AuthenticatedUser) {
    const request = await this.prisma.leaveRequest.findUnique({
      where: { id },
      include: { employee: { select: { userId: true } } },
    });
    if (!request) throw new NotFoundException('Leave request not found');
    if (request.status !== LeaveStatus.PENDING) throw new ConflictException('This leave request has already been decided');

    const isHr = actor.roles.some((role) => ['Super Admin', 'HR Admin', 'HR Executive'].includes(role));
    const isManager = actor.roles.some((role) => ['Department Manager', 'Field Supervisor'].includes(role));
    const approver = await this.prisma.employee.findUnique({ where: { userId: actor.userId }, select: { id: true } });
    if (!approver) throw new ForbiddenException('Approver employee profile not found');
    if (request.currentApprovalStage === 'MANAGER') {
      if (isHr || !isManager) throw new ForbiddenException('This request must first be reviewed by the employee manager');
      const directReport = await this.prisma.employee.findFirst({
        where: { id: request.employeeId, managerId: approver.id }, select: { id: true },
      });
      if (!directReport) throw new ForbiddenException('You can only review leave requests from your direct reports');
    } else if (request.currentApprovalStage === 'HR') {
      if (!isHr) throw new ForbiddenException('This request is awaiting HR approval');
    } else {
      throw new ConflictException('Leave request has no pending approval stage');
    }

    return this.prisma.$transaction(async (tx) => {
      const currentStep = await tx.leaveApprovalStep.findFirst({
        where: { requestId: id, status: 'PENDING' }, orderBy: { sequence: 'asc' },
      });
      if (!currentStep || currentStep.stage !== request.currentApprovalStage) {
        throw new ConflictException('Approval stage changed; refresh and try again');
      }
      const stepChanged = await tx.leaveApprovalStep.updateMany({
        where: { id: currentStep.id, status: 'PENDING' },
        data: { status: dto.decision, approverId: approver.id, decisionNote: dto.note, decidedAt: new Date() },
      });
      if (stepChanged.count !== 1) throw new ConflictException('Approval step was already decided');

      const isFinalStage = request.currentApprovalStage === 'HR' || dto.decision === 'REJECTED';
      if (!isFinalStage) {
        const changed = await tx.leaveRequest.updateMany({
          where: { id, status: LeaveStatus.PENDING, currentApprovalStage: 'MANAGER' },
          data: { currentApprovalStage: 'HR' },
        });
        if (changed.count !== 1) throw new ConflictException('Leave request changed; refresh and try again');
        await tx.leaveApprovalStep.create({data:{requestId:id,stage:'HR',sequence:2,status:'PENDING'}});
        const hrUsers = await tx.user.findMany({
          where: { status: 'ACTIVE', userRoles: { some: { role: { name: { in: ['Super Admin','HR Admin','HR Executive'] } } } } },
          select: { id: true },
        });
        if (hrUsers.length) await tx.notification.createMany({data:hrUsers.map((u)=>({
          userId:u.id,title:'Leave request awaiting HR approval',
          message:'A manager approved a leave request. HR review is now required.',
          type:'LEAVE',link:'/leave',
        }))});
      } else {
        const finalStatus = dto.decision === 'APPROVED' ? LeaveStatus.APPROVED : LeaveStatus.REJECTED;
        const changed = await tx.leaveRequest.updateMany({
          where: { id, status: LeaveStatus.PENDING, currentApprovalStage: request.currentApprovalStage },
          data: { status: finalStatus, approverId: approver.id, decisionNote: dto.note, decidedAt: new Date(), currentApprovalStage: 'COMPLETED' },
        });
        if (changed.count !== 1) throw new ConflictException('Leave request status changed; refresh and try again');

        if (dto.decision === 'APPROVED' && request.leaveType === 'COMP_OFF') {
          await this.consumeCompOff(tx, request.employeeId, request.totalDays, request.endDate);
        }
        if (dto.decision === 'APPROVED' && request.leaveType !== 'UNPAID' && request.leaveType !== 'COMP_OFF') {
          const policy = await tx.leavePolicy.findUnique({ where: { leaveType: request.leaveType } });
          if (policy?.isActive) {
            const year = request.startDate.getUTCFullYear();
            const balance = await tx.leaveBalance.findUnique({ where: { employeeId_leaveType_year: { employeeId: request.employeeId, leaveType: request.leaveType, year } } });
            const available = (balance?.openingBalance ?? 0) + (balance?.carriedForward ?? 0) + (balance?.accrued ?? 0) + (balance?.adjustments ?? 0) - (balance?.used ?? 0);
            if (!policy.allowNegativeBalance && available < request.totalDays) throw new BadRequestException('Insufficient leave balance at approval time');
            await tx.leaveBalance.upsert({
              where: { employeeId_leaveType_year: { employeeId: request.employeeId, leaveType: request.leaveType, year } },
              create: { employeeId: request.employeeId, leaveType: request.leaveType, year, used: request.totalDays },
              update: { used: { increment: request.totalDays } },
            });
          }
        }
        if (request.employee.userId) await tx.notification.create({
          data: { userId: request.employee.userId, title: dto.decision === 'APPROVED' ? 'Leave approved' : 'Leave rejected',
            message: dto.note?.trim() || `Your leave request was ${dto.decision.toLowerCase()}.`, type:'LEAVE', link:'/leave' },
        });
      }

      const updated = await tx.leaveRequest.findUniqueOrThrow({ where: { id } });
      await tx.auditLog.create({
        data: { actorUserId: actor.userId, action: request.currentApprovalStage === 'MANAGER' && dto.decision === 'APPROVED' ? 'LEAVE_MANAGER_APPROVED_AWAITING_HR' : (dto.decision === 'APPROVED' ? 'LEAVE_APPROVED' : 'LEAVE_REJECTED'),
          entityType: 'LeaveRequest', entityId: id, metadata: { stage: request.currentApprovalStage, note: dto.note } },
      });
      return updated;
    });
  }

  listHolidays(from?: string, to?: string) {
    const where: Prisma.HolidayWhereInput = {};
    if (from || to) {
      where.holidayDate = {
        ...(from ? { gte: this.dateOnly(from) } : {}),
        ...(to ? { lte: this.dateOnly(to) } : {}),
      };
    }
    return this.prisma.holiday.findMany({ where, orderBy: { holidayDate: 'asc' } });
  }

  async createHoliday(dto: CreateHolidayDto, actor: AuthenticatedUser) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const holiday = await tx.holiday.create({
          data: { name: dto.name, holidayDate: this.dateOnly(dto.holidayDate), isOptional: dto.isOptional, description: dto.description },
        });
        await tx.auditLog.create({ data: { actorUserId: actor.userId, action: 'HOLIDAY_CREATED', entityType: 'Holiday', entityId: holiday.id } });
        const recipients = await tx.user.findMany({
          where: { status: 'ACTIVE', id: { not: actor.userId } },
          select: { id: true },
        });
        if (recipients.length) {
          await tx.notification.createMany({
            data: recipients.map((recipient) => ({
              userId: recipient.id,
              title: 'Holiday calendar updated',
              message: dto.name + ' has been added to the holiday calendar for ' + dto.holidayDate.slice(0, 10) + '.',
              type: 'HOLIDAY',
              link: '/leave',
            })),
          });
        }
        return holiday;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('This holiday already exists for that date');
      }
      throw error;
    }
  }
}