import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
export class UpdateAssetStatusDto {
  @IsIn(['AVAILABLE','MAINTENANCE','RETIRED']) status!: string;
  @IsOptional() @IsString() @MaxLength(1000) note?: string;
}