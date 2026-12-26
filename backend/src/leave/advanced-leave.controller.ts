import { Body, Controller, Get, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthenticatedUser, CurrentUser } from '../auth/decorators/current-user.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AdvancedLeaveService } from './advanced-leave.service';
import { UpsertLeavePolicyDto } from './dto/upsert-leave-policy.dto';
import { UpdateLeaveCalendarDto } from './dto/update-leave-calendar.dto';
import { AdjustLeaveBalanceDto } from './dto/adjust-leave-balance.dto';
const HR=['Super Admin','HR Admin','HR Executive'];
@Controller('leave')
@UseGuards(JwtAuthGuard,RolesGuard,PermissionsGuard)
export class AdvancedLeaveController {
 constructor(private readonly advanced:AdvancedLeaveService){}
 @Get('policies') @Roles(...HR) @Permissions('leave.policy.manage')
 policies(){return this.advanced.policies();}
 @Get('policies/history') @Roles(...HR) @Permissions('leave.policy.manage')
 policyHistory(){return this.advanced.policyHistory();}
 @Post('policies') @Roles(...HR) @Permissions('leave.policy.manage')
 upsertPolicy(@Body() dto:UpsertLeavePolicyDto,@CurrentUser() user:AuthenticatedUser){return this.advanced.upsertPolicy(dto,user);}
 @Get('calendar-settings') @Roles(...HR) @Permissions('leave.policy.manage')
 calendar(){return this.advanced.calendar();}
 @Patch('calendar-settings') @Roles(...HR) @Permissions('leave.policy.manage')
 updateCalendar(@Body() dto:UpdateLeaveCalendarDto,@CurrentUser() user:AuthenticatedUser){return this.advanced.updateCalendar(dto,user);}
 @Get('balances/me') @Permissions('leave.read.own')
 myBalances(@CurrentUser() user:AuthenticatedUser){return this.advanced.myBalances(user);}
 @Get('balances') @Roles(...HR) @Permissions('leave.balance.read')
 balances(){return this.advanced.allBalances();}
 @Get('balances/reconciliation') @Roles(...HR) @Permissions('leave.balance.read')
 reconcileBalances(){return this.advanced.reconcileBalances();}
 @Post('balances/adjust') @Roles(...HR) @Permissions('leave.balance.adjust')
 adjust(@Body() dto:AdjustLeaveBalanceDto,@CurrentUser() user:AuthenticatedUser){return this.advanced.adjust(dto,user);}
}