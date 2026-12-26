import { IsIn, IsNumber, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
export class AdjustLeaveBalanceDto {
 @IsString() employeeId!: string;
 @IsIn(['CASUAL','SICK','EARNED','UNPAID','OTHER']) leaveType!: 'CASUAL'|'SICK'|'EARNED'|'UNPAID'|'OTHER';
 @IsNumber() @Min(-365) @Max(365) amount!: number;
 @IsString() @MinLength(5) @MaxLength(500) reason!: string;
}