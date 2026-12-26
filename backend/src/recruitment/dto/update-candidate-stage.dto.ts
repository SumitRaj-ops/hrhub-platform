import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateCandidateStageDto {
  @IsIn(['APPLIED','SHORTLISTED','INTERVIEW','SELECTED','REJECTED','WITHDRAWN']) stage!: string;
  @IsOptional() @IsString() @MaxLength(2000) note?: string;
}
