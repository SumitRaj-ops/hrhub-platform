import { IsDateString, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateLifecycleCaseDto {
  @IsIn(['ONBOARDING', 'EXIT'])
  type!: 'ONBOARDING' | 'EXIT';

  @IsOptional() @IsDateString()
  effectiveDate?: string;

  @IsOptional() @IsString() @MaxLength(2000)
  notes?: string;
}
