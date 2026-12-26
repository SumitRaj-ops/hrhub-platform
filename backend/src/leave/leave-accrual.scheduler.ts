import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class LeaveAccrualScheduler implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(LeaveAccrualScheduler.name);
  private timer?: NodeJS.Timeout;
  private lastRunDate = '';

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit() {
    // Check hourly; the database advisory lock makes this safe if the API has
    // more than one running instance. Monthly upserts are idempotent.
    this.timer = setInterval(() => void this.runIfDue(), 60 * 60 * 1000);
    void this.runIfDue();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private async runIfDue() {
    const now = new Date();
    // Run daily after the first day so downtime on the 1st is caught up.
    // Daily upserts also include employees or policies added later in the month.
    if (now.getUTCDate() < 1 || now.getUTCHours() < 2) return;
    const dateKey = now.toISOString().slice(0, 10);
    if (this.lastRunDate === dateKey) return;
    try {
      const result = await this.prisma.$transaction(async (tx) => {
        const lock = await tx.$queryRaw<Array<{ locked: boolean }>>`SELECT pg_try_advisory_xact_lock(76120420261226) AS locked`;
        if (!lock[0]?.locked) return { skipped: true, employees: 0, balances: 0 };
        const year = now.getUTCFullYear();
        const [employees, policies] = await Promise.all([
          tx.employee.findMany({
            where: { employmentStatus: { not: 'EXITED' } },
            select: { id: true, dateOfJoining: true },
          }),
          tx.leavePolicy.findMany({ where: { isActive: true } }),
        ]);
        let balances = 0;
        for (const employee of employees) {
          for (const policy of policies) {
            const joiningYear = employee.dateOfJoining?.getUTCFullYear();
            const elapsedMonths = joiningYear !== undefined && joiningYear > year
              ? 0
              : joiningYear === year
                ? Math.max(0, now.getUTCMonth() + 1 - (employee.dateOfJoining?.getUTCMonth() ?? 0))
                : now.getUTCMonth() + 1;
            const accrued = policy.accrualMethod === 'ANNUAL'
              ? (elapsedMonths >= 12 ? policy.annualEntitlement : 0)
              : policy.annualEntitlement * elapsedMonths / 12;
            const previous = await tx.leaveBalance.findUnique({
              where: { employeeId_leaveType_year: { employeeId: employee.id, leaveType: policy.leaveType, year: year - 1 } },
            });
            const previousAvailable = Math.max(0,
              (previous?.openingBalance ?? 0) + (previous?.carriedForward ?? 0) +
              (previous?.accrued ?? 0) + (previous?.adjustments ?? 0) - (previous?.used ?? 0));
            const carry = Math.min(previousAvailable, policy.carryForwardLimit ?? 0);
            await tx.leaveBalance.upsert({
              where: { employeeId_leaveType_year: { employeeId: employee.id, leaveType: policy.leaveType, year } },
              create: { employeeId: employee.id, leaveType: policy.leaveType, year, carriedForward: carry, accrued },
              update: { accrued },
            });
            balances++;
          }
        }
        return { skipped: false, employees: employees.length, balances };
      }, { timeout: 120000 });
      if (!result.skipped) this.lastRunDate = dateKey;
      this.logger.log(`Leave accrual run ${dateKey}: ${JSON.stringify(result)}`);
    } catch (error) {
      this.lastRunDate = '';
      this.logger.error('Scheduled leave accrual failed', error instanceof Error ? error.stack : String(error));
    }
  }
}
