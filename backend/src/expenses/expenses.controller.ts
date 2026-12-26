import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthenticatedUser, CurrentUser } from '../auth/decorators/current-user.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { DecideExpenseDto } from './dto/decide-expense.dto';
import { ExpensesService } from './expenses.service';
const ACCESS_ROLES = ['Super Admin','HR Admin','HR Executive','Accounts','Department Manager','Field Supervisor','Employee'];
@Controller('expenses')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Roles(...ACCESS_ROLES)
export class ExpensesController {
  constructor(private readonly expenses: ExpensesService) {}
  @Get()
  @Permissions('expense.read')
  list(@CurrentUser() user: AuthenticatedUser) { return this.expenses.list(user); }
  @Post()
  @Permissions('expense.create')
  create(@Body() dto: CreateExpenseDto, @CurrentUser() user: AuthenticatedUser) { return this.expenses.create(dto,user); }
  @Patch(':id/decision')
  @Roles('Super Admin','HR Admin','HR Executive','Department Manager','Field Supervisor')
  @Permissions('expense.review')
  decide(@Param('id',ParseUUIDPipe) id:string,@Body() dto:DecideExpenseDto,@CurrentUser() user:AuthenticatedUser) { return this.expenses.decide(id,dto,user); }
  @Patch(':id/paid')
  @Roles('Super Admin','Accounts')
  @Permissions('expense.pay')
  markPaid(@Param('id',ParseUUIDPipe) id:string,@CurrentUser() user:AuthenticatedUser) { return this.expenses.markPaid(id,user); }
}