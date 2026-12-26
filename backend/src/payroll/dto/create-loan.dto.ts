import { IsDateString, IsIn, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
export class CreateLoanDto {
 @IsString() @IsIn(['LOAN','ADVANCE']) loanType = 'ADVANCE';
 @IsNumber({maxDecimalPlaces:2}) @Min(1) @Max(100000000) principal!: number;
 @IsNumber({maxDecimalPlaces:2}) @Min(1) @Max(100000000) monthlyInstallment!: number;
 @IsDateString() startDate!: string;
 @IsOptional() @IsString() @MaxLength(1000) notes?: string;
}