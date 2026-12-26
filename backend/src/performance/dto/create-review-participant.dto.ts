import { IsBoolean, IsIn, IsOptional, IsUUID } from 'class-validator';

export class CreateReviewParticipantDto {
  @IsUUID() reviewerEmployeeId!: string;
  @IsIn(['SELF','MANAGER','PEER','DIRECT_REPORT']) reviewerType!: string;
  @IsOptional() @IsBoolean() isAnonymous?: boolean;
}
