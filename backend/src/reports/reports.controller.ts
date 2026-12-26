import { Controller, Get, UseGuards } from '@nestjs/common';
import { CurrentUser, AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ReportsService } from './reports.service';
@Controller('reports')
@UseGuards(JwtAuthGuard,RolesGuard,PermissionsGuard)
@Roles('Super Admin','HR Admin','HR Executive','Accounts')
export class ReportsController {
 constructor(private readonly reports:ReportsService){}
 @Get('overview')
 @Permissions('report.overview.read')
 overview(@CurrentUser() user:AuthenticatedUser){return this.reports.overview(user);}
}
