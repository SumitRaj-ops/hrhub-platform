import { IsDateString, IsIn, IsNumber, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';

export class CreateJobOpeningDto {
  @IsString() @MinLength(2) @MaxLength(150) title!: string;
  @IsString() @MinLength(2) @MaxLength(40) jobCode!: string;
  @IsOptional() @IsString() @MaxLength(5000) description?: string;
  @IsOptional() @IsIn(['FULL_TIME','PART_TIME','CONTRACT','INTERN','TEMPORARY']) employmentType?: string;
  @IsOptional() @IsString() @MaxLength(150) location?: string;
  @IsOptional() @IsNumber() @Min(0) salaryMin?: number;
  @IsOptional() @IsNumber() @Min(0) salaryMax?: number;
  @IsOptional() @IsString() departmentId?: string;
  @IsOptional() @IsDateString() openingDate?: string;
  @IsOptional() @IsDateString() closingDate?: string;
}
