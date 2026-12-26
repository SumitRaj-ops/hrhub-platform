import { IsDateString, IsIn, IsNumber, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
export class CreateReimbursementDto {
 @IsString() @IsIn(['TRAVEL','FOOD','ACCOMMODATION','OFFICE_SUPPLIES','FUEL','COMMUNICATION','MEDICAL','OTHER']) category!: string;
 @IsString() @MinLength(3) @MaxLength(1000) description!: string;
 @IsNumber({maxDecimalPlaces:2}) @Min(0.01) @Max(10000000) amount!: number;
 @IsDateString() expenseDate!: string;
}