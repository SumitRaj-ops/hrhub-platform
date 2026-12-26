import { Module } from '@nestjs/common';
import { PayrollController } from './payroll.controller';
import { PayrollService } from './payroll.service';
import { AdvancedPayrollController } from './advanced-payroll.controller';
import { AdvancedPayrollService } from './advanced-payroll.service';
@Module({controllers:[PayrollController,AdvancedPayrollController],providers:[PayrollService,AdvancedPayrollService]})
export class PayrollModule {}