import { Module } from '@nestjs/common';
import { AttendanceController } from './attendance.controller';
import { AttendanceService } from './attendance.service';
import { AdvancedAttendanceController } from './advanced-attendance.controller';
import { AdvancedAttendanceService } from './advanced-attendance.service';

@Module({
  controllers: [AttendanceController, AdvancedAttendanceController],
  providers: [AttendanceService, AdvancedAttendanceService],
})
export class AttendanceModule {}