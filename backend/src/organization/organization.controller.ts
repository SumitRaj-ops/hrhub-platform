import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthenticatedUser, CurrentUser } from '../auth/decorators/current-user.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateBranchDto } from './dto/create-branch.dto';
import { UpdateBranchDto } from './dto/update-branch.dto';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';
import { CreateDesignationDto } from './dto/create-designation.dto';
import { UpdateDesignationDto } from './dto/update-designation.dto';
import { OrganizationService } from './organization.service';

const READ_ROLES = ['Super Admin', 'HR Admin', 'HR Executive', 'Department Manager', 'Field Supervisor'];
const WRITE_ROLES = ['Super Admin', 'HR Admin', 'HR Executive'];

@Controller('organization')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class OrganizationController {
  constructor(private readonly organization: OrganizationService) {}

  @Get('branches')
  @Roles(...READ_ROLES)
  @Permissions('branch.read')
  branches() { return this.organization.listBranches(); }

  @Post('branches')
  @Roles(...WRITE_ROLES)
  @Permissions('branch.create')
  createBranch(@Body() dto: CreateBranchDto, @CurrentUser() user: AuthenticatedUser) {
    return this.organization.createBranch(dto, user);
  }

  @Patch('branches/:id')
  @Roles(...WRITE_ROLES)
  @Permissions('branch.update')
  updateBranch(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateBranchDto, @CurrentUser() user: AuthenticatedUser) {
    return this.organization.updateBranch(id, dto, user);
  }

  @Get('departments')
  @Roles(...READ_ROLES)
  @Permissions('department.read')
  departments() { return this.organization.listDepartments(); }

  @Post('departments')
  @Roles(...WRITE_ROLES)
  @Permissions('department.create')
  createDepartment(@Body() dto: CreateDepartmentDto, @CurrentUser() user: AuthenticatedUser) {
    return this.organization.createDepartment(dto, user);
  }

  @Patch('departments/:id')
  @Roles(...WRITE_ROLES)
  @Permissions('department.update')
  updateDepartment(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateDepartmentDto, @CurrentUser() user: AuthenticatedUser) {
    return this.organization.updateDepartment(id, dto, user);
  }

  @Get('designations')
  @Roles(...READ_ROLES)
  @Permissions('designation.read')
  designations() { return this.organization.listDesignations(); }

  @Post('designations')
  @Roles(...WRITE_ROLES)
  @Permissions('designation.create')
  createDesignation(@Body() dto: CreateDesignationDto, @CurrentUser() user: AuthenticatedUser) {
    return this.organization.createDesignation(dto, user);
  }

  @Patch('designations/:id')
  @Roles(...WRITE_ROLES)
  @Permissions('designation.update')
  updateDesignation(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateDesignationDto, @CurrentUser() user: AuthenticatedUser) {
    return this.organization.updateDesignation(id, dto, user);
  }
}
