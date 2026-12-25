import { IsBoolean, IsEnum, IsNumber, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

export class CheckInDto {
  @IsEnum(['OFFICE', 'FIELD'])
  source!: 'OFFICE' | 'FIELD';

  @IsOptional() @IsUUID()
  shiftId?: string;

  @IsOptional() @IsBoolean()
  locationConsent?: boolean;

  @IsOptional() @IsNumber() @Min(-90) @Max(90)
  latitude?: number;

  @IsOptional() @IsNumber() @Min(-180) @Max(180)
  longitude?: number;

  @IsOptional() @IsString() @MaxLength(500)
  notes?: string;
}