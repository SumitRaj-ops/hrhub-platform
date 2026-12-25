import { Body, Controller, Get, Headers, Ip, Post, Query, UseGuards } from '@nestjs/common';
import { AuthenticatedUser, CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AttendanceService } from './attendance.service';
import { CheckInDto } from './dto/check-in.dto';
import { CheckOutDto } from './dto/check-out.dto';
import { CreateShiftDto } from './dto/create-shift.dto';
import { ListAttendanceDto } from './dto/list-attendance.dto';

const HR_ROLES = ['Super Admin', 'HR Admin', 'HR Executive', 'Department Manager', 'Field Supervisor'];
const ADMIN_ROLES = ['Super Admin', 'HR Admin', 'HR Executive'];

@Controller('attendance')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  @Post('check-in')
  checkIn(@Body() dto: CheckInDto, @CurrentUser() user: AuthenticatedUser, @Ip() ip: string, @Headers('user-agent') agent?: string) {
    return this.attendance.checkIn(dto, user, ip, agent);
  }

  @Post('check-out')
  checkOut(@Body() dto: CheckOutDto, @CurrentUser() user: AuthenticatedUser, @Ip() ip: string, @Headers('user-agent') agent?: string) {
    return this.attendance.checkOut(dto, user, ip, agent);
  }

  @Post('break/start')
  startBreak(@CurrentUser() user: AuthenticatedUser) { return this.attendance.startBreak(user); }

  @Post('break/end')
  endBreak(@CurrentUser() user: AuthenticatedUser) { return this.attendance.endBreak(user); }

  @Get('me')
  myAttendance(@CurrentUser() user: AuthenticatedUser) { return this.attendance.myAttendance(user); }

  @Get()
  @Roles(...HR_ROLES)
  list(@Query() query: ListAttendanceDto) { return this.attendance.list(query); }

  @Get('shifts')
  @Roles(...HR_ROLES)
  shifts() { return this.attendance.listShifts(); }

  @Post('shifts')
  @Roles(...ADMIN_ROLES)
  createShift(@Body() dto: CreateShiftDto, @CurrentUser() user: AuthenticatedUser) {
    return this.attendance.createShift(dto, user);
  }
}