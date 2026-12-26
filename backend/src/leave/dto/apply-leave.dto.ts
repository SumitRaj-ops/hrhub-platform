import { IsDateString, IsIn, IsString, IsOptional, IsBoolean, MaxLength, MinLength } from 'class-validator';

export class ApplyLeaveDto {
  @IsIn(['CASUAL', 'SICK', 'EARNED', 'UNPAID', 'OTHER'])
  leaveType!: 'CASUAL' | 'SICK' | 'EARNED' | 'UNPAID' | 'OTHER';

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;

  @IsOptional() @IsBoolean()
  isHalfDay?: boolean;

  @IsString() @MinLength(5) @MaxLength(1000)
  reason!: string;
}