import { IsIn, IsNumber, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';
export class AdjustLeaveBalanceDto {
 @IsUUID() employeeId!: string;
 @IsIn(['CASUAL','SICK','EARNED','UNPAID','OTHER']) leaveType!: 'CASUAL'|'SICK'|'EARNED'|'UNPAID'|'OTHER';
 @IsNumber() @Min(-365) @Max(365) amount!: number;
 @IsString() @MinLength(5) @MaxLength(500) reason!: string;
}