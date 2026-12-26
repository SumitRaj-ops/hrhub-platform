import { IsBoolean, IsIn, IsNumber, Max, Min } from 'class-validator';
export class UpsertLeavePolicyDto {
 @IsIn(['CASUAL','SICK','EARNED','UNPAID','OTHER']) leaveType!: 'CASUAL'|'SICK'|'EARNED'|'UNPAID'|'OTHER';
 @IsNumber() @Min(0) @Max(365) annualEntitlement!: number;
 @IsIn(['MONTHLY','ANNUAL']) accrualMethod!: 'MONTHLY'|'ANNUAL';
 @IsNumber() @Min(0) @Max(365) carryForwardLimit!: number;
 @IsBoolean() includeWeeklyOffs!: boolean;
 @IsBoolean() includeHolidays!: boolean;
 @IsBoolean() allowNegativeBalance!: boolean;
 @IsBoolean() requiresApproval!: boolean;
 @IsBoolean() isActive!: boolean;
}