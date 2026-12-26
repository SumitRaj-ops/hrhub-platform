import { IsDateString, IsEmail, IsEnum, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { EmploymentStatus } from '@prisma/client';

export class CreateEmployeeDto {
  @IsString() @MinLength(2) @MaxLength(30)
  employeeCode!: string;

  @IsString() @MinLength(1) @MaxLength(80)
  firstName!: string;

  @IsOptional() @IsString() @MaxLength(80)
  lastName?: string;

  @IsOptional() @IsEmail() @MaxLength(160)
  workEmail?: string;

  @IsOptional() @IsString() @MaxLength(25)
  phone?: string;

  @IsOptional() @IsDateString()
  dateOfJoining?: string;

  @IsOptional() @IsDateString()
  dateOfExit?: string;

  @IsOptional() @IsEnum(EmploymentStatus)
  employmentStatus?: EmploymentStatus;

  @IsOptional() @IsUUID()
  branchId?: string;

  @IsOptional() @IsUUID()
  departmentId?: string;

  @IsOptional() @IsUUID()
  designationId?: string;

  @IsOptional() @IsUUID()
  managerId?: string;

  @IsOptional() @IsUUID()
  shiftId?: string;
}
