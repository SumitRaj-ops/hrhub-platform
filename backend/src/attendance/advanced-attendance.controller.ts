import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthenticatedUser, CurrentUser } from '../auth/decorators/current-user.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AdvancedAttendanceService } from './advanced-attendance.service';
import { CreateAttendanceRegularizationDto } from './dto/create-attendance-regularization.dto';
import { CreateOvertimeDto } from './dto/create-overtime.dto';
import { ReviewAttendanceRequestDto } from './dto/review-attendance-request.dto';
import { UpdateAttendancePolicyDto } from './dto/update-attendance-policy.dto';
const ALL=['Super Admin','HR Admin','HR Executive','Department Manager','Field Supervisor','Employee'];
const HR=['Super Admin','HR Admin','HR Executive'];
@Controller('attendance')
@UseGuards(JwtAuthGuard,RolesGuard,PermissionsGuard)
export class AdvancedAttendanceController {
 constructor(private readonly advanced:AdvancedAttendanceService){}
 @Get('policy') @Roles(...HR) @Permissions('attendance.read')
 policy(){return this.advanced.policy();}
 @Patch('policy') @Roles(...HR) @Permissions('attendance.policy.update')
 updatePolicy(@Body() dto:UpdateAttendancePolicyDto,@CurrentUser() user:AuthenticatedUser){return this.advanced.updatePolicy(dto,user);}
 @Get('regularizations') @Roles(...ALL) @Permissions('attendance.request')
 regularizations(@CurrentUser() user:AuthenticatedUser){return this.advanced.regularizations(user);}
 @Post('regularizations') @Roles(...ALL) @Permissions('attendance.request')
 createRegularization(@Body() dto:CreateAttendanceRegularizationDto,@CurrentUser() user:AuthenticatedUser){return this.advanced.createRegularization(dto,user);}
 @Patch('regularizations/:id/review') @Roles(...HR) @Permissions('attendance.review')
 reviewRegularization(@Param('id',ParseUUIDPipe) id:string,@Body() dto:ReviewAttendanceRequestDto,@CurrentUser() user:AuthenticatedUser){return this.advanced.reviewRegularization(id,dto,user);}
 @Get('overtime') @Roles(...ALL) @Permissions('attendance.request')
 overtimes(@CurrentUser() user:AuthenticatedUser){return this.advanced.overtimes(user);}
 @Post('overtime') @Roles(...ALL) @Permissions('attendance.request')
 createOvertime(@Body() dto:CreateOvertimeDto,@CurrentUser() user:AuthenticatedUser){return this.advanced.createOvertime(dto,user);}
 @Patch('overtime/:id/review') @Roles(...HR) @Permissions('attendance.review')
 reviewOvertime(@Param('id',ParseUUIDPipe) id:string,@Body() dto:ReviewAttendanceRequestDto,@CurrentUser() user:AuthenticatedUser){return this.advanced.reviewOvertime(id,dto,user);}
 @Get('comp-offs') @Roles(...ALL) @Permissions('attendance.request')
 compOffs(@CurrentUser() user:AuthenticatedUser){return this.advanced.compOffs(user);}
}