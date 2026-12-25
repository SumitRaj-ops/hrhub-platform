import { Type } from 'class-transformer';
import { IsDateString, IsIn, IsOptional, IsUUID, Max, Min } from 'class-validator';

export class ListAttendanceDto {
  @IsOptional() @IsDateString()
  date?: string;

  @IsOptional() @IsUUID()
  employeeId?: string;

  @IsOptional() @IsIn(['OFFICE', 'FIELD'])
  source?: 'OFFICE' | 'FIELD';

  @IsOptional() @Type(() => Number) @Min(1)
  page = 1;

  @IsOptional() @Type(() => Number) @Min(1) @Max(100)
  limit = 25;
}