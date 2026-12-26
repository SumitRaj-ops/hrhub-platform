import { Module } from '@nestjs/common';
import { EmployeesController } from './employees.controller';
import { EmployeesService } from './employees.service';
import { EmployeeLifecycleController } from './employee-lifecycle.controller';
import { EmployeeLifecycleService } from './employee-lifecycle.service';

@Module({
  controllers: [EmployeesController, EmployeeLifecycleController],
  providers: [EmployeesService, EmployeeLifecycleService],
})
export class EmployeesModule {}
