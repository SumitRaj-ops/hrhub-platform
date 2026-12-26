import { IsDateString, IsIn, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
export class CreateAssetDto {
  @IsString() @MinLength(2) @MaxLength(80) assetCode!: string;
  @IsString() @MinLength(2) @MaxLength(160) name!: string;
  @IsString() @IsIn(['LAPTOP','DESKTOP','MOBILE','TABLET','ACCESSORY','FURNITURE','VEHICLE','OTHER']) category!: string;
  @IsOptional() @IsString() @MaxLength(160) serialNumber?: string;
  @IsOptional() @IsDateString() purchaseDate?: string;
  @IsOptional() @IsNumber({maxDecimalPlaces:2}) @Min(0) @Max(100000000) purchaseCost?: number;
  @IsOptional() @IsString() @MaxLength(2000) notes?: string;
}