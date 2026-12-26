import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AuthenticatedUser, CurrentUser } from '../auth/decorators/current-user.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ApplyLeaveDto } from './dto/apply-leave.dto';
import { CreateHolidayDto } from './dto/create-holiday.dto';
import { DecideLeaveDto } from './dto/decide-leave.dto';
import { LeaveService } from './leave.service';

const REVIEW_ROLES = ['Super Admin', 'HR Admin', 'HR Executive', 'Department Manager', 'Field Supervisor'];
const HR_ROLES = ['Super Admin', 'HR Admin', 'HR Executive'];

@Controller('leave')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class LeaveController {
  constructor(private readonly leave: LeaveService) {}

  @Post('requests')
  @Permissions('leave.apply')
  apply(@Body() dto: ApplyLeaveDto, @CurrentUser() user: AuthenticatedUser) {
    return this.leave.apply(dto, user);
  }

  @Get('requests/me')
  @Permissions('leave.read.own')
  myRequests(@CurrentUser() user: AuthenticatedUser) {
    return this.leave.myRequests(user);
  }

  @Patch('requests/:id/cancel')
  @Permissions('leave.cancel.own')
  cancel(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.leave.cancel(id, user);
  }

  @Get('requests/pending')
  @Roles(...REVIEW_ROLES)
  @Permissions('leave.review')
  pending(@CurrentUser() user: AuthenticatedUser) {
    return this.leave.pending(user);
  }

  @Patch('requests/:id/decision')
  @Roles(...REVIEW_ROLES)
  @Permissions('leave.review')
  decide(@Param('id', ParseUUIDPipe) id: string, @Body() dto: DecideLeaveDto, @CurrentUser() user: AuthenticatedUser) {
    return this.leave.decide(id, dto, user);
  }

  @Get('holidays')
  @Permissions('holiday.read')
  holidays(@Query('from') from?: string, @Query('to') to?: string) {
    return this.leave.listHolidays(from, to);
  }

  @Post('holidays')
  @Roles(...HR_ROLES)
  @Permissions('holiday.create')
  createHoliday(@Body() dto: CreateHolidayDto, @CurrentUser() user: AuthenticatedUser) {
    return this.leave.createHoliday(dto, user);
  }
}