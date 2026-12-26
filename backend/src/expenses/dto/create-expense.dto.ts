import { IsDateString, IsIn, IsNumber, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
export class CreateExpenseDto {
  @IsString() @IsIn(['TRAVEL','FOOD','ACCOMMODATION','OFFICE_SUPPLIES','FUEL','COMMUNICATION','OTHER'])
  category!: string;
  @IsString() @MinLength(3) @MaxLength(2000)
  description!: string;
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) @Max(10000000)
  amount!: number;
  @IsDateString()
  expenseDate!: string;
}