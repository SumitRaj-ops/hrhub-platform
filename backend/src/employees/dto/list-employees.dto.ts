import { Type } from 'class-transformer';
import { IsEnum, IsOptional, IsString, MaxLength, Min, Max } from 'class-validator';
import { EmploymentStatus } from '@prisma/client';

export class ListEmployeesDto {
  @IsOptional() @Type(() => Number) @Min(1)
  page = 1;

  @IsOptional() @Type(() => Number) @Min(1) @Max(100)
  limit = 20;

  @IsOptional() @IsString() @MaxLength(100)
  search?: string;

  @IsOptional() @IsEnum(EmploymentStatus)
  employmentStatus?: EmploymentStatus;
}
