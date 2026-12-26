import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
export class AssignAssetDto {
  @IsOptional() @IsUUID() employeeId?: string;
  @IsOptional() @IsString() @MaxLength(1000) note?: string;
}