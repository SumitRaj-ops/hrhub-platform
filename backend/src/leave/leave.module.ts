import { Module } from '@nestjs/common';
import { LeaveController } from './leave.controller';
import { LeaveService } from './leave.service';
import { AdvancedLeaveController } from './advanced-leave.controller';
import { AdvancedLeaveService } from './advanced-leave.service';

@Module({
  controllers: [LeaveController, AdvancedLeaveController],
  providers: [LeaveService, AdvancedLeaveService],
})
export class LeaveModule {}