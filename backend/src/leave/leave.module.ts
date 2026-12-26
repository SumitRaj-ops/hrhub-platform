import { Module } from '@nestjs/common';
import { LeaveController } from './leave.controller';
import { LeaveService } from './leave.service';
import { AdvancedLeaveController } from './advanced-leave.controller';
import { AdvancedLeaveService } from './advanced-leave.service';
import { LeaveAccrualScheduler } from './leave-accrual.scheduler';

@Module({
  controllers: [LeaveController, AdvancedLeaveController],
  providers: [LeaveService, AdvancedLeaveService, LeaveAccrualScheduler],
})
export class LeaveModule {}