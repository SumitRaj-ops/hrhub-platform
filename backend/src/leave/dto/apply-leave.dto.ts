import { IsDateString, IsIn, IsString, MaxLength, MinLength } from 'class-validator';

export class ApplyLeaveDto {
  @IsIn(['CASUAL', 'SICK', 'EARNED', 'UNPAID', 'OTHER'])
  leaveType!: 'CASUAL' | 'SICK' | 'EARNED' | 'UNPAID' | 'OTHER';

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;

  @IsString() @MinLength(5) @MaxLength(1000)
  reason!: string;
}