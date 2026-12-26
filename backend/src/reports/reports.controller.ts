import { Controller, Get, UseGuards } from '@nestjs/common';
import { CurrentUser, AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ReportsService } from './reports.service';
@Controller('reports')
@UseGuards(JwtAuthGuard,RolesGuard)
@Roles('Super Admin','HR Admin','HR Executive','Accounts')
export class ReportsController {
 constructor(private readonly reports:ReportsService){}
 @Get('overview') overview(@CurrentUser() user:AuthenticatedUser){return this.reports.overview(user);}
}