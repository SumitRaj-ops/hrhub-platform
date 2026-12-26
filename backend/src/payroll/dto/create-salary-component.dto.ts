import { IsBoolean, IsIn, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
export class CreateSalaryComponentDto {
 @IsString() @MinLength(2) @MaxLength(30) code!: string;
 @IsString() @MinLength(2) @MaxLength(100) name!: string;
 @IsString() @IsIn(['EARNING','DEDUCTION']) componentType!: string;
 @IsOptional() @IsString() @IsIn(['FIXED','PERCENTAGE']) calculationType = 'FIXED';
 @IsOptional() @IsNumber({maxDecimalPlaces:2}) @Min(0) @Max(100000000) defaultAmount = 0;
 @IsOptional() @IsBoolean() isTaxable = true;
 @IsOptional() @IsNumber() @Min(0) @Max(10000) sortOrder = 0;
}