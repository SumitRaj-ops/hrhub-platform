import { IsBoolean, IsDateString, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateHolidayDto {
  @IsString() @MinLength(2) @MaxLength(120)
  name!: string;

  @IsDateString()
  holidayDate!: string;

  @IsOptional() @IsBoolean()
  isOptional?: boolean;

  @IsOptional() @IsString() @MaxLength(500)
  description?: string;
}