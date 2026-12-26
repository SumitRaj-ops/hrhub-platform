import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthenticatedUser, CurrentUser } from '../auth/decorators/current-user.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskStatusDto } from './dto/update-task-status.dto';
import { TasksService } from './tasks.service';

const WORKSPACE_ROLES = ['Super Admin', 'HR Admin', 'HR Executive', 'Department Manager', 'Field Supervisor', 'Employee'];

@Controller('tasks')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Roles(...WORKSPACE_ROLES)
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get()
  @Permissions('task.read')
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.tasks.list(user);
  }

  @Post()
  @Roles('Super Admin', 'HR Admin', 'HR Executive', 'Department Manager', 'Field Supervisor')
  @Permissions('task.create')
  create(@Body() dto: CreateTaskDto, @CurrentUser() user: AuthenticatedUser) {
    return this.tasks.create(dto, user);
  }

  @Patch(':id/status')
  @Permissions('task.status.update')
  updateStatus(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateTaskStatusDto, @CurrentUser() user: AuthenticatedUser) {
    return this.tasks.updateStatus(id, dto, user);
  }
}
