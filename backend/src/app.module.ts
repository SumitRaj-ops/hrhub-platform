import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { HealthController } from './health/health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { EmployeesModule } from './employees/employees.module';
import { OrganizationModule } from './organization/organization.module';
import { AttendanceModule } from './attendance/attendance.module';
import { LeaveModule } from './leave/leave.module';
import { PayrollModule } from './payroll/payroll.module';
import { EmployeeDocumentsModule } from './employee-documents/employee-documents.module';
import { AuditModule } from './audit/audit.module';
import { RecruitmentModule } from './recruitment/recruitment.module';
import { TasksModule } from './tasks/tasks.module';
import { PerformanceModule } from './performance/performance.module';
import { ExpensesModule } from './expenses/expenses.module';
import { AssetsModule } from './assets/assets.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ReportsModule } from './reports/reports.module';
import { TrainingModule } from './training/training.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    EmployeesModule,
    OrganizationModule,
    AttendanceModule,
    LeaveModule,
    PayrollModule,
    EmployeeDocumentsModule,
    AuditModule,
    RecruitmentModule,
    TasksModule,
    PerformanceModule,
    ExpensesModule,
    AssetsModule,
    NotificationsModule,
    ReportsModule,
    TrainingModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
