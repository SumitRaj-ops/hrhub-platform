import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AuthenticatedUser, CurrentUser } from '../auth/decorators/current-user.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateLifecycleCaseDto } from './dto/create-lifecycle-case.dto';
import { EmployeeLifecycleService } from './employee-lifecycle.service';

const HR_ROLES = ['Super Admin', 'HR Admin', 'HR Executive'];

@Controller('employee-lifecycle')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Roles(...HR_ROLES)
export class EmployeeLifecycleController {
  constructor(private readonly lifecycle: EmployeeLifecycleService) {}

  @Get()
  @Permissions('lifecycle.read')
  list(@Query('employeeId', new ParseUUIDPipe({ optional: true })) employeeId?: string) {
    return this.lifecycle.list(employeeId);
  }

  @Post()
  @Permissions('lifecycle.create')
  create(@Body() dto: CreateLifecycleCaseDto, @Query('employeeId', new ParseUUIDPipe()) employeeId: string, @CurrentUser() user: AuthenticatedUser) {
    return this.lifecycle.create({ ...dto, employeeId } as CreateLifecycleCaseDto, user);
  }

  @Patch(':caseId/tasks/:taskId')
  @Permissions('lifecycle.update')
  completeTask(@Param('caseId', ParseUUIDPipe) caseId: string, @Param('taskId', ParseUUIDPipe) taskId: string, @Body('completed') completed: boolean, @CurrentUser() user: AuthenticatedUser) {
    return this.lifecycle.completeTask(caseId, taskId, completed, user);
  }

  @Patch(':caseId/complete')
  @Permissions('lifecycle.update')
  completeCase(@Param('caseId', ParseUUIDPipe) caseId: string, @CurrentUser() user: AuthenticatedUser) {
    return this.lifecycle.completeCase(caseId, user);
  }
}
