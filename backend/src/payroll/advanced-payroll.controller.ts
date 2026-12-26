import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { AuthenticatedUser, CurrentUser } from '../auth/decorators/current-user.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AdvancedPayrollService } from './advanced-payroll.service';
import { CreateSalaryComponentDto } from './dto/create-salary-component.dto';
import { CreateLoanDto } from './dto/create-loan.dto';
import { CreateReimbursementDto } from './dto/create-reimbursement.dto';
import { DecidePayrollRequestDto } from './dto/decide-payroll-request.dto';
import { UpsertStatutoryConfigDto } from './dto/upsert-statutory-config.dto';
const HR=['Super Admin','HR Admin','HR Executive','Accounts'];
@Controller('payroll')
@UseGuards(JwtAuthGuard,RolesGuard,PermissionsGuard)
export class AdvancedPayrollController{
 constructor(private readonly payroll:AdvancedPayrollService){}
 @Get('components') @Roles(...HR) @Permissions('payroll.component.read') components(){return this.payroll.listComponents();}
 @Post('components') @Roles('Super Admin','HR Admin','Accounts') @Permissions('payroll.component.manage') component(@Body() dto:CreateSalaryComponentDto,@CurrentUser() user:AuthenticatedUser){return this.payroll.createComponent(dto,user);}
 @Get('employees/:employeeId/components') @Roles(...HR) @Permissions('payroll.component.read') structureComponents(@Param('employeeId',ParseUUIDPipe) employeeId:string){return this.payroll.getStructureComponents(employeeId);}
 @Put('employees/:employeeId/components') @Roles('Super Admin','HR Admin','Accounts') @Permissions('payroll.component.manage') assignStructureComponents(@Param('employeeId',ParseUUIDPipe) employeeId:string,@Body() body:{items:Array<{componentId:string;amount:number}>},@CurrentUser() user:AuthenticatedUser){return this.payroll.assignStructureComponents(employeeId,body.items??[],user);}
 @Post('loans') @Permissions('payroll.loan.request') loan(@Body() dto:CreateLoanDto,@CurrentUser() user:AuthenticatedUser){return this.payroll.createLoan(dto,user);}
 @Get('loans') @Permissions('payroll.loan.read') loans(@CurrentUser() user:AuthenticatedUser){return this.payroll.listLoans(user);}
 @Patch('loans/:id/decision') @Roles('Super Admin','HR Admin','Accounts') @Permissions('payroll.loan.review') decideLoan(@Param('id',ParseUUIDPipe) id:string,@Body() dto:DecidePayrollRequestDto,@CurrentUser() user:AuthenticatedUser){return this.payroll.decideLoan(id,dto,user);}
 @Post('reimbursements') @Permissions('payroll.reimbursement.request') reimbursement(@Body() dto:CreateReimbursementDto,@CurrentUser() user:AuthenticatedUser){return this.payroll.createReimbursement(dto,user);}
 @Get('reimbursements') @Permissions('payroll.reimbursement.read') reimbursements(@CurrentUser() user:AuthenticatedUser){return this.payroll.listReimbursements(user);}
 @Patch('reimbursements/:id/decision') @Roles('Super Admin','HR Admin','Accounts') @Permissions('payroll.reimbursement.review') decideReimbursement(@Param('id',ParseUUIDPipe) id:string,@Body() dto:DecidePayrollRequestDto,@CurrentUser() user:AuthenticatedUser){return this.payroll.decideReimbursement(id,dto,user);}
 @Get('statutory-config') @Roles(...HR) @Permissions('payroll.statutory.read') statutory(){return this.payroll.listStatutory();}
 @Post('statutory-config') @Roles('Super Admin','HR Admin','Accounts') @Permissions('payroll.statutory.manage') statutoryUpsert(@Body() dto:UpsertStatutoryConfigDto,@CurrentUser() user:AuthenticatedUser){return this.payroll.upsertStatutory(dto,user);}
}