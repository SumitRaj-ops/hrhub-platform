import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AuthenticatedUser, CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ApplyLeaveDto } from './dto/apply-leave.dto';
import { CreateHolidayDto } from './dto/create-holiday.dto';
import { DecideLeaveDto } from './dto/decide-leave.dto';
import { LeaveService } from './leave.service';

const REVIEW_ROLES = ['Super Admin', 'HR Admin', 'HR Executive', 'Department Manager', 'Field Supervisor'];
const HR_ROLES = ['Super Admin', 'HR Admin', 'HR Executive'];

@Controller('leave')
@UseGuards(JwtAuthGuard, RolesGuard)
export class LeaveController {
  constructor(private readonly leave: LeaveService) {}

  @Post('requests')
  apply(@Body() dto: ApplyLeaveDto, @CurrentUser() user: AuthenticatedUser) {
    return this.leave.apply(dto, user);
  }

  @Get('requests/me')
  myRequests(@CurrentUser() user: AuthenticatedUser) {
    return this.leave.myRequests(user);
  }

  @Patch('requests/:id/cancel')
  cancel(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.leave.cancel(id, user);
  }

  @Get('requests/pending')
  @Roles(...REVIEW_ROLES)
  pending(@CurrentUser() user: AuthenticatedUser) {
    return this.leave.pending(user);
  }

  @Patch('requests/:id/decision')
  @Roles(...REVIEW_ROLES)
  decide(@Param('id', ParseUUIDPipe) id: string, @Body() dto: DecideLeaveDto, @CurrentUser() user: AuthenticatedUser) {
    return this.leave.decide(id, dto, user);
  }

  @Get('holidays')
  holidays(@Query('from') from?: string, @Query('to') to?: string) {
    return this.leave.listHolidays(from, to);
  }

  @Post('holidays')
  @Roles(...HR_ROLES)
  createHoliday(@Body() dto: CreateHolidayDto, @CurrentUser() user: AuthenticatedUser) {
    return this.leave.createHoliday(dto, user);
  }
}