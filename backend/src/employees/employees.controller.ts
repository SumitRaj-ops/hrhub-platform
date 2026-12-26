import { Body, Controller, Get, Headers, Ip, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AuthenticatedUser, CurrentUser } from '../auth/decorators/current-user.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { ListEmployeesDto } from './dto/list-employees.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { EmployeesService } from './employees.service';

const HR_READ_ROLES = ['Super Admin', 'HR Admin', 'HR Executive', 'Department Manager', 'Field Supervisor'];
const HR_WRITE_ROLES = ['Super Admin', 'HR Admin', 'HR Executive'];

@Controller('employees')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class EmployeesController {
  constructor(private readonly employees: EmployeesService) {}

  @Get('me')
  myProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.employees.myProfile(user.userId);
  }

  @Get()
  @Roles(...HR_READ_ROLES)
  @Permissions('employee.read')
  list(@Query() query: ListEmployeesDto) {
    return this.employees.list(query);
  }

  @Get(':id')
  @Roles(...HR_READ_ROLES)
  @Permissions('employee.read')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.employees.findOne(id);
  }

  @Post()
  @Roles(...HR_WRITE_ROLES)
  @Permissions('employee.create')
  create(
    @Body() dto: CreateEmployeeDto,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string,
    @Headers('user-agent') userAgent?: string,
  ) {
    return this.employees.create(dto, user, ip, userAgent);
  }

  @Patch(':id')
  @Roles(...HR_WRITE_ROLES)
  @Permissions('employee.update')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEmployeeDto,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string,
    @Headers('user-agent') userAgent?: string,
  ) {
    return this.employees.update(id, dto, user, ip, userAgent);
  }
}
