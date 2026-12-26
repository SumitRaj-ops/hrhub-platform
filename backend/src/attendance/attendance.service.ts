import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { AttendanceSource, Prisma } from '@prisma/client';
import { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { CheckInDto } from './dto/check-in.dto';
import { CheckOutDto } from './dto/check-out.dto';
import { CreateShiftDto } from './dto/create-shift.dto';
import { UpdateShiftDto } from './dto/update-shift.dto';
import { ListAttendanceDto } from './dto/list-attendance.dto';

@Injectable()
export class AttendanceService {
  constructor(private readonly prisma: PrismaService) {}

  private istDate(now = new Date()): string {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(now);
    const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
    return `${get('year')}-${get('month')}-${get('day')}`;
  }

  private istMinutes(now = new Date()): number {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(now);
    const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? 0);
    const minute = Number(parts.find((part) => part.type === 'minute')?.value ?? 0);
    return hour * 60 + minute;
  }

  private async employeeFor(userId: string) {
    const employee = await this.prisma.employee.findUnique({ where: { userId }, select: { id: true, employeeCode: true, managerId: true, shiftId: true } });
    if (!employee) throw new NotFoundException('Employee profile is not linked to this account');
    return employee;
  }

  async checkIn(dto: CheckInDto, actor: AuthenticatedUser, ip?: string, userAgent?: string) {
    const employee = await this.employeeFor(actor.userId);
    if (dto.source === 'FIELD' && (dto.locationConsent !== true || dto.latitude === undefined || dto.longitude === undefined)) {
      throw new ForbiddenException('Field check-in requires one-time location permission and coordinates');
    }
    if (dto.source === 'OFFICE' && ((dto.latitude !== undefined) !== (dto.longitude !== undefined))) {
      throw new ConflictException('Provide both latitude and longitude, or neither');
    }
    const now = new Date();
    const date = this.istDate(now);
    const activeShift = await this.prisma.attendance.findFirst({
      where: { employeeId: employee.id, checkOutAt: null, checkInAt: { gte: new Date(now.getTime() - 20 * 60 * 60 * 1000) } },
      select: { id: true, workDate: true },
      orderBy: { checkInAt: 'desc' },
    });
    if (activeShift) throw new ConflictException('You already have an active attendance shift. Check out before starting another shift.');
    let status: 'PRESENT' | 'LATE' = 'PRESENT';
    const assignedShiftId = employee.shiftId ?? undefined;
    if (assignedShiftId) {
      const shift = await this.prisma.shift.findFirst({ where: { id: assignedShiftId, isActive: true } });
      if (!shift) throw new NotFoundException('Active shift not found');
      const [hour, minute] = shift.startTime.split(':').map(Number);
      if (this.istMinutes(now) > hour * 60 + minute + shift.graceMinutes) status = 'LATE';
    }
    try {
      return await this.prisma.$transaction(async (tx) => {
        const record = await tx.attendance.create({
          data: {
            employeeId: employee.id,
            shiftId: assignedShiftId,
            workDate: new Date(`${date}T00:00:00.000Z`),
            source: dto.source as AttendanceSource,
            status,
            checkInAt: now,
            checkInLatitude: dto.locationConsent ? dto.latitude : undefined,
            checkInLongitude: dto.locationConsent ? dto.longitude : undefined,
            locationConsent: dto.locationConsent === true,
            notes: dto.notes,
          },
          include: { shift: true },
        });
        await tx.auditLog.create({
          data: { actorUserId: actor.userId, action: 'ATTENDANCE_CHECK_IN', entityType: 'Attendance', entityId: record.id, ipAddress: ip, userAgent, metadata: { source: dto.source, employeeCode: employee.employeeCode } },
        });
        if (status === 'LATE' && employee.managerId) {
          const manager = await tx.employee.findUnique({ where: { id: employee.managerId }, select: { userId: true } });
          if (manager?.userId && manager.userId !== actor.userId) {
            await tx.notification.create({
              data: {
                userId: manager.userId,
                title: 'Late attendance check-in',
                message: employee.employeeCode + ' checked in after the shift grace period.',
                type: 'ATTENDANCE',
                link: '/attendance',
              },
            });
          }
        }
        return record;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Attendance already exists for today');
      }
      throw error;
    }
  }

  async checkOut(dto: CheckOutDto, actor: AuthenticatedUser, ip?: string, userAgent?: string) {
    const employee = await this.employeeFor(actor.userId);
    const now = new Date();
    // A night shift may finish after midnight. Find the employee's most recent
    // still-open attendance record instead of looking only at today's workDate.
    const cutoff = new Date(now.getTime() - 20 * 60 * 60 * 1000);
    const record = await this.prisma.attendance.findFirst({
      where: { employeeId: employee.id, checkOutAt: null, checkInAt: { gte: cutoff } },
      orderBy: { checkInAt: 'desc' },
    });
    if (!record) throw new NotFoundException('No check-in found for today');
    if (record.checkOutAt) throw new ConflictException('You have already checked out');
    if (record.source === 'FIELD' && (dto.locationConsent !== true || dto.latitude === undefined || dto.longitude === undefined)) {
      throw new ForbiddenException('Field check-out requires one-time location permission and coordinates');
    }
    if (record.source === 'OFFICE' && ((dto.latitude !== undefined) !== (dto.longitude !== undefined))) {
      throw new ConflictException('Provide both latitude and longitude, or neither');
    }
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.attendance.update({
        where: { id: record.id },
        data: {
          checkOutAt: new Date(),
          checkOutLatitude: dto.locationConsent ? dto.latitude : undefined,
          checkOutLongitude: dto.locationConsent ? dto.longitude : undefined,
          locationConsent: record.locationConsent || dto.locationConsent === true,
        },
        include: { breaks: true, shift: true },
      });
      await tx.auditLog.create({
        data: { actorUserId: actor.userId, action: 'ATTENDANCE_CHECK_OUT', entityType: 'Attendance', entityId: record.id, ipAddress: ip, userAgent },
      });
      return updated;
    });
  }

  async startBreak(actor: AuthenticatedUser) {
    const employee = await this.employeeFor(actor.userId);
    const cutoff = new Date(Date.now() - 20 * 60 * 60 * 1000);
    const record = await this.prisma.attendance.findFirst({
      where: { employeeId: employee.id, checkOutAt: null, checkInAt: { gte: cutoff } },
      include: { breaks: { where: { endedAt: null } } },
      orderBy: { checkInAt: 'desc' },
    });
    if (!record || record.checkOutAt) throw new ConflictException('You must be checked in and not checked out');
    if (record.breaks.length) throw new ConflictException('A break is already running');
    return this.prisma.attendanceBreak.create({ data: { attendanceId: record.id } });
  }

  async endBreak(actor: AuthenticatedUser) {
    const employee = await this.employeeFor(actor.userId);
    const cutoff = new Date(Date.now() - 20 * 60 * 60 * 1000);
    const record = await this.prisma.attendance.findFirst({
      where: { employeeId: employee.id, checkOutAt: null, checkInAt: { gte: cutoff } },
      include: { breaks: { where: { endedAt: null }, orderBy: { startedAt: 'desc' }, take: 1 } },
      orderBy: { checkInAt: 'desc' },
    });
    const activeBreak = record?.breaks[0];
    if (!activeBreak) throw new NotFoundException('No active break found');
    return this.prisma.attendanceBreak.update({ where: { id: activeBreak.id }, data: { endedAt: new Date() } });
  }

  async myAttendance(actor: AuthenticatedUser) {
    const employee = await this.employeeFor(actor.userId);
    const cutoff = new Date(Date.now() - 20 * 60 * 60 * 1000);
    return this.prisma.attendance.findFirst({
      where: { employeeId: employee.id, checkInAt: { gte: cutoff } },
      include: { shift: true, breaks: { orderBy: { startedAt: 'asc' } } },
      orderBy: { checkInAt: 'desc' },
    });
  }

  list(query: ListAttendanceDto) {
    const date = query.date ?? this.istDate();
    const workDate = new Date(`${date}T00:00:00.000Z`);
    const where: Prisma.AttendanceWhereInput = {
      workDate,
      ...(query.employeeId ? { employeeId: query.employeeId } : {}),
      ...(query.source ? { source: query.source } : {}),
    };
    const page = query.page || 1;
    const limit = query.limit || 25;
    return this.prisma.$transaction([
      this.prisma.attendance.findMany({
        where, include: {
          employee: { select: { id: true, employeeCode: true, firstName: true, lastName: true, department: { select: { name: true } } } },
          shift: true, breaks: true,
        },
        orderBy: { checkInAt: 'desc' }, skip: (page - 1) * limit, take: limit,
      }),
      this.prisma.attendance.count({ where }),
    ]).then(([items, total]) => ({ items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } }));
  }

  async createShift(dto: CreateShiftDto, actor: AuthenticatedUser) {
    try {
      const shift = await this.prisma.shift.create({ data: dto });
      await this.prisma.auditLog.create({ data: { actorUserId: actor.userId, action: 'SHIFT_CREATED', entityType: 'Shift', entityId: shift.id, metadata: { code: shift.code } } });
      return shift;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Shift code already exists');
      }
      throw error;
    }
  }

  async updateShift(id: string, dto: UpdateShiftDto, actor: AuthenticatedUser) {
    const existing = await this.prisma.shift.findUnique({ where: { id }, select: { id: true, code: true } });
    if (!existing) throw new NotFoundException('Shift not found');
    try {
      return await this.prisma.$transaction(async (tx) => {
        const shift = await tx.shift.update({ where: { id }, data: dto });
        await tx.auditLog.create({
          data: {
            actorUserId: actor.userId,
            action: 'SHIFT_UPDATED',
            entityType: 'Shift',
            entityId: shift.id,
            metadata: { code: shift.code, changedFields: Object.keys(dto) },
          },
        });
        return shift;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Shift code already exists');
      }
      throw error;
    }
  }

  listShifts() {
    return this.prisma.shift.findMany({ orderBy: { name: 'asc' } });
  }
}