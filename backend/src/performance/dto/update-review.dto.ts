import { IsIn, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class UpdateReviewDto {
  @IsIn(['DRAFT','SUBMITTED','ACKNOWLEDGED','CLOSED']) status!: string;
  @IsOptional() @IsNumber() @Min(0) @Max(5) rating?: number;
  @IsOptional() @IsString() @MaxLength(3000) strengths?: string;
  @IsOptional() @IsString() @MaxLength(3000) improvements?: string;
  @IsOptional() @IsString() @MaxLength(3000) feedback?: string;
}
