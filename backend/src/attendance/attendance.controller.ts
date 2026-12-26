import { Body, Controller, Get, Headers, Ip, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AuthenticatedUser, CurrentUser } from '../auth/decorators/current-user.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AttendanceService } from './attendance.service';
import { CheckInDto } from './dto/check-in.dto';
import { CheckOutDto } from './dto/check-out.dto';
import { CreateShiftDto } from './dto/create-shift.dto';
import { UpdateShiftDto } from './dto/update-shift.dto';
import { ListAttendanceDto } from './dto/list-attendance.dto';

const HR_ROLES = ['Super Admin', 'HR Admin', 'HR Executive', 'Department Manager', 'Field Supervisor'];
const ADMIN_ROLES = ['Super Admin', 'HR Admin', 'HR Executive'];

@Controller('attendance')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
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
  @Permissions('attendance.read')
  list(@Query() query: ListAttendanceDto) { return this.attendance.list(query); }

  @Patch('shifts/:id')
  @Roles(...ADMIN_ROLES)
  @Permissions('shift.update')
  updateShift(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateShiftDto, @CurrentUser() user: AuthenticatedUser) {
    return this.attendance.updateShift(id, dto, user);
  }

  @Get('shifts')
  @Roles(...HR_ROLES)
  @Permissions('attendance.read')
  shifts() { return this.attendance.listShifts(); }

  @Post('shifts')
  @Roles(...ADMIN_ROLES)
  @Permissions('shift.create')
  createShift(@Body() dto: CreateShiftDto, @CurrentUser() user: AuthenticatedUser) {
    return this.attendance.createShift(dto, user);
  }
}