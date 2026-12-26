import { IsDateString, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class CreateReviewDto {
  @IsUUID() employeeId!: string;
  @IsUUID() reviewerId!: string;
  @IsString() @MinLength(2) @MaxLength(100) cycleName!: string;
  @IsDateString() periodStart!: string;
  @IsDateString() periodEnd!: string;
}
