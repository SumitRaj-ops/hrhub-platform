import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthenticatedUser, CurrentUser } from '../auth/decorators/current-user.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreatePayrollRunDto } from './dto/create-payroll-run.dto';
import { SetSalaryDto } from './dto/set-salary.dto';
import { PayrollService } from './payroll.service';

const PAYROLL_ROLES = ['Super Admin', 'HR Admin', 'Accounts'];
const APPROVER_ROLES = ['Super Admin', 'Accounts'];

@Controller('payroll')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class PayrollController {
  constructor(private readonly payroll: PayrollService) {}

  @Post('salary-structures')
  @Roles(...PAYROLL_ROLES)
  @Permissions('payroll.salary.manage')
  setSalary(@Body() dto: SetSalaryDto, @CurrentUser() user: AuthenticatedUser) {
    return this.payroll.setSalary(dto, user);
  }

  @Get('salary-structures/:employeeId')
  @Roles(...PAYROLL_ROLES)
  @Permissions('payroll.salary.read')
  getSalary(@Param('employeeId', ParseUUIDPipe) employeeId: string) {
    return this.payroll.getSalary(employeeId);
  }

  @Post('runs')
  @Roles(...PAYROLL_ROLES)
  @Permissions('payroll.run.manage')
  createRun(@Body() dto: CreatePayrollRunDto, @CurrentUser() user: AuthenticatedUser) {
    return this.payroll.createRun(dto, user);
  }

  @Get('runs')
  @Roles(...PAYROLL_ROLES)
  @Permissions('payroll.run.read')
  listRuns() { return this.payroll.listRuns(); }

  @Patch('runs/:id/approve')
  @Roles(...APPROVER_ROLES)
  @Permissions('payroll.run.approve')
  approve(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.payroll.approveRun(id, user);
  }

  @Patch('runs/:id/mark-paid')
  @Roles(...APPROVER_ROLES)
  @Permissions('payroll.run.pay')
  markPaid(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.payroll.markPaid(id, user);
  }

  @Get('payslips/me')
  @Permissions('payroll.payslip.read.own')
  myPayslips(@CurrentUser() user: AuthenticatedUser) { return this.payroll.myPayslips(user); }

  @Get('payslips/:id')
  @Permissions('payroll.payslip.read.own')
  payslip(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.payroll.payslip(id, user);
  }
}