import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { EmploymentStatus, LeaveStatus, PayrollStatus, Prisma } from '@prisma/client';
import { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePayrollRunDto } from './dto/create-payroll-run.dto';
import { SetSalaryDto } from './dto/set-salary.dto';

@Injectable()
export class PayrollService {
  constructor(private readonly prisma: PrismaService) {}

  async setSalary(dto: SetSalaryDto, actor: AuthenticatedUser) {
    const employee = await this.prisma.employee.findUnique({ where: { id: dto.employeeId }, select: { id: true } });
    if (!employee) throw new NotFoundException('Employee not found');
    const data = {
      basicSalary: new Prisma.Decimal(dto.basicSalary),
      hra: new Prisma.Decimal(dto.hra ?? 0),
      otherEarnings: new Prisma.Decimal(dto.otherEarnings ?? 0),
      pfDeduction: new Prisma.Decimal(dto.pfDeduction ?? 0),
      esiDeduction: new Prisma.Decimal(dto.esiDeduction ?? 0),
      otherDeductions: new Prisma.Decimal(dto.otherDeductions ?? 0),
      effectiveFrom: new Date(dto.effectiveFrom.slice(0, 10) + 'T00:00:00.000Z'),
      isActive: true,
    };
    const salary = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.salaryStructure.findFirst({ where: { employeeId: dto.employeeId, effectiveFrom: data.effectiveFrom } });
      await tx.salaryStructure.updateMany({ where: { employeeId: dto.employeeId, isActive: true }, data: { isActive: false } });
      if (existing) return tx.salaryStructure.update({ where: { id: existing.id }, data: { ...data, isActive: true } });
      return tx.salaryStructure.create({ data: { employeeId: dto.employeeId, ...data } });
    });
    await this.prisma.auditLog.create({
      data: { actorUserId: actor.userId, action: 'SALARY_STRUCTURE_SET', entityType: 'SalaryStructure', entityId: salary.id, metadata: { employeeId: dto.employeeId } },
    });
    return salary;
  }

  async getSalary(employeeId: string) {
    const salary = await this.prisma.salaryStructure.findFirst({
      where: { employeeId, effectiveFrom: { lte: new Date() } },
      orderBy: { effectiveFrom: 'desc' },
      select: { id: true, employeeId: true, basicSalary: true, hra: true, otherEarnings: true, pfDeduction: true, esiDeduction: true, otherDeductions: true, effectiveFrom: true, isActive: true, updatedAt: true },
    });
    if (!salary) throw new NotFoundException('Salary structure not found');
    return salary;
  }

  async createRun(dto: CreatePayrollRunDto, actor: AuthenticatedUser) {
    const existing = await this.prisma.payrollRun.findUnique({ where: { month_year: { month: dto.month, year: dto.year } } });
    if (existing) throw new ConflictException('Payroll run already exists for this month');
    const periodEnd = new Date(Date.UTC(dto.year, dto.month, 0));
    const employees = await this.prisma.employee.findMany({
      where: { employmentStatus: EmploymentStatus.ACTIVE, salaryStructures: { some: { effectiveFrom: { lte: periodEnd } } } },
      include: { salaryStructures: { where: { effectiveFrom: { lte: periodEnd } }, orderBy: { effectiveFrom: 'desc' }, take: 1 } },
    });
    if (!employees.length) throw new ConflictException('No active employees have an effective salary structure for this period');

    // Attendance is captured as a transparent payslip summary only. It does not
    // automatically reduce salary because work calendars and unpaid-day policy
    // have not yet been configured and approved.
    const periodStart = new Date(Date.UTC(dto.year, dto.month - 1, 1));
    const attendanceRecords = await this.prisma.attendance.findMany({
      where: {
        employeeId: { in: employees.map((employee) => employee.id) },
        workDate: { gte: periodStart, lte: periodEnd },
      },
      select: { employeeId: true, status: true },
    });
    const attendanceByEmployee = new Map<string, { attendanceDays: number; presentDays: number; lateDays: number; halfDays: number; absentDays: number }>();
    for (const record of attendanceRecords) {
      const summary = attendanceByEmployee.get(record.employeeId) ?? {
        attendanceDays: 0, presentDays: 0, lateDays: 0, halfDays: 0, absentDays: 0,
      };
      summary.attendanceDays += 1;
      if (record.status === 'PRESENT') summary.presentDays += 1;
      if (record.status === 'LATE') summary.lateDays += 1;
      if (record.status === 'HALF_DAY') summary.halfDays += 1;
      if (record.status === 'ABSENT') summary.absentDays += 1;
      attendanceByEmployee.set(record.employeeId, summary);
    }

    const approvedLeaves = await this.prisma.leaveRequest.findMany({
      where: {
        employeeId: { in: employees.map((employee) => employee.id) },
        status: LeaveStatus.APPROVED,
        startDate: { lte: periodEnd },
        endDate: { gte: periodStart },
      },
      select: { employeeId: true, startDate: true, endDate: true, isHalfDay: true },
    });
    const leaveByEmployee = new Map<string, number>();
    for (const leave of approvedLeaves) {
      const start = leave.startDate > periodStart ? leave.startDate : periodStart;
      const end = leave.endDate < periodEnd ? leave.endDate : periodEnd;
      const overlapDays = Math.floor((Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate()) - Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate())) / 86400000) + 1;
      const days = leave.isHalfDay ? 0.5 : Math.max(0, overlapDays);
      leaveByEmployee.set(leave.employeeId, (leaveByEmployee.get(leave.employeeId) ?? 0) + days);
    }

    const rows = employees.map((employee) => {
      const salary = employee.salaryStructures[0];
      if (!salary) throw new ConflictException('No effective salary structure found for employee ' + employee.employeeCode);
      const basic = Number(salary.basicSalary);
      const hra = Number(salary.hra);
      const otherEarnings = Number(salary.otherEarnings);
      const pf = Number(salary.pfDeduction);
      const esi = Number(salary.esiDeduction);
      const otherDeductions = Number(salary.otherDeductions);
      const gross = basic + hra + otherEarnings;
      const deductions = pf + esi + otherDeductions;
      const net = gross - deductions;
      if (net < 0) throw new ConflictException(`Deductions exceed gross salary for employee ${employee.employeeCode}`);
      const attendance = attendanceByEmployee.get(employee.id) ?? {
        attendanceDays: 0, presentDays: 0, lateDays: 0, halfDays: 0, absentDays: 0,
      };
      const approvedLeaveDays = leaveByEmployee.get(employee.id) ?? 0;
      return { employeeId: employee.id, basic, hra, otherEarnings, gross, pf, esi, otherDeductions, deductions, net, approvedLeaveDays, ...attendance };
    });
    const round = (value: number) => new Prisma.Decimal(value.toFixed(2));
    try {
      return await this.prisma.$transaction(async (tx) => {
        const run = await tx.payrollRun.create({
          data: {
            month: dto.month, year: dto.year, status: PayrollStatus.PROCESSED,
            employeeCount: rows.length,
            totalGross: round(rows.reduce((sum, row) => sum + row.gross, 0)),
            totalDeductions: round(rows.reduce((sum, row) => sum + row.deductions, 0)),
            totalNet: round(rows.reduce((sum, row) => sum + row.net, 0)),
            processedAt: new Date(),
            payslips: { create: rows.map((row) => ({
              employeeId: row.employeeId,
              basicSalary: round(row.basic), hra: round(row.hra), otherEarnings: round(row.otherEarnings),
              grossSalary: round(row.gross), pfDeduction: round(row.pf), esiDeduction: round(row.esi),
              otherDeductions: round(row.otherDeductions), totalDeductions: round(row.deductions), netSalary: round(row.net),
              attendanceDays: row.attendanceDays, presentDays: row.presentDays, lateDays: row.lateDays,
              halfDays: row.halfDays, absentDays: row.absentDays, approvedLeaveDays: row.approvedLeaveDays,
            })) },
          },
          include: { _count: { select: { payslips: true } } },
        });
        await tx.auditLog.create({
          data: { actorUserId: actor.userId, action: 'PAYROLL_PROCESSED', entityType: 'PayrollRun', entityId: run.id, metadata: { month: dto.month, year: dto.year, employeeCount: rows.length } },
        });
        return run;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Payroll run already exists for this month');
      }
      throw error;
    }
  }

  async approveRun(id: string, actor: AuthenticatedUser) {
    return this.prisma.$transaction(async (tx) => {
      const run = await tx.payrollRun.findUnique({ where: { id } });
      if (!run) throw new NotFoundException('Payroll run not found');
      if (run.status !== PayrollStatus.PROCESSED) throw new ConflictException('Only processed payroll can be approved');
      const changed = await tx.payrollRun.updateMany({
        where: { id, status: PayrollStatus.PROCESSED },
        data: { status: PayrollStatus.APPROVED, approvedAt: new Date() },
      });
      if (changed.count !== 1) throw new ConflictException('Payroll status changed; refresh and try again');
      await tx.auditLog.create({ data: { actorUserId: actor.userId, action: 'PAYROLL_APPROVED', entityType: 'PayrollRun', entityId: id } });
      return tx.payrollRun.findUniqueOrThrow({ where: { id } });
    });
  }

  async markPaid(id: string, actor: AuthenticatedUser) {
    return this.prisma.$transaction(async (tx) => {
      const run = await tx.payrollRun.findUnique({
        where: { id },
        include: { payslips: { include: { employee: { select: { userId: true } } } } },
      });
      if (!run) throw new NotFoundException('Payroll run not found');
      if (run.status !== PayrollStatus.APPROVED) throw new ConflictException('Only approved payroll can be marked paid');

      const changed = await tx.payrollRun.updateMany({
        where: { id, status: PayrollStatus.APPROVED },
        data: { status: PayrollStatus.PAID, paidAt: new Date() },
      });
      if (changed.count !== 1) throw new ConflictException('Payroll status changed; refresh and try again');

      await tx.auditLog.create({
        data: { actorUserId: actor.userId, action: 'PAYROLL_MARKED_PAID', entityType: 'PayrollRun', entityId: id },
      });
      const notifications = run.payslips
        .filter((slip) => slip.employee.userId)
        .map((slip) => ({
          userId: slip.employee.userId!,
          title: 'Salary credited',
          message: `Your salary for ${run.month}/${run.year} has been marked as paid. View your payslip in Payroll.`,
          type: 'PAYROLL',
          link: '/payroll',
        }));
      if (notifications.length) await tx.notification.createMany({ data: notifications });
      return tx.payrollRun.findUniqueOrThrow({ where: { id } });
    });
  }

  listRuns() {
    return this.prisma.payrollRun.findMany({
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
      include: { _count: { select: { payslips: true } } },
    });
  }

  async myPayslips(actor: AuthenticatedUser) {
    const employee = await this.prisma.employee.findUnique({ where: { userId: actor.userId }, select: { id: true } });
    if (!employee) throw new NotFoundException('Employee profile is not linked to this account');
    return this.prisma.payslip.findMany({
      where: { employeeId: employee.id, payrollRun: { status: { in: [PayrollStatus.APPROVED, PayrollStatus.PAID] } } },
      include: { payrollRun: { select: { month: true, year: true, status: true, paidAt: true } } },
      orderBy: [{ payrollRun: { year: 'desc' } }, { payrollRun: { month: 'desc' } }],
    });
  }

  async payslip(id: string, actor: AuthenticatedUser) {
    const slip = await this.prisma.payslip.findUnique({
      where: { id },
      include: { employee: { select: { id: true, userId: true, employeeCode: true, firstName: true, lastName: true } }, payrollRun: true },
    });
    if (!slip) throw new NotFoundException('Payslip not found');
    const isHr = actor.roles.some((role) => ['Super Admin', 'HR Admin', 'HR Executive', 'Accounts'].includes(role));
    if (!isHr && slip.employee.userId !== actor.userId) throw new ForbiddenException('You can only view your own payslip');
    const { userId, ...employee } = slip.employee;
    return { ...slip, employee };
  }
}