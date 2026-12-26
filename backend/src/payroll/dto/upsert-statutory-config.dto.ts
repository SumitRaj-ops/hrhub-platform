import { IsBoolean, IsDateString, IsIn, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
export class UpsertStatutoryConfigDto {
 @IsString() @IsIn(['PF','ESI','TDS','PROFESSIONAL_TAX','OTHER']) code!: string;
 @IsString() @MaxLength(100) displayName!: string;
 @IsBoolean() enabled!: boolean;
 @IsOptional() @IsNumber({maxDecimalPlaces:4}) @Min(0) @Max(100) employeeRate?: number;
 @IsOptional() @IsNumber({maxDecimalPlaces:4}) @Min(0) @Max(100) employerRate?: number;
 @IsOptional() @IsNumber({maxDecimalPlaces:2}) @Min(0) wageCeiling?: number;
 @IsDateString() effectiveFrom!: string;
 @IsOptional() @IsDateString() effectiveTo?: string;
 @IsOptional() @IsString() @MaxLength(1000) notes?: string;
}