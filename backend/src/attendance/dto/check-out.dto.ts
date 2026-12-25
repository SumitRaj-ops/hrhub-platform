import { IsBoolean, IsNumber, IsOptional, Max, Min } from 'class-validator';

export class CheckOutDto {
  @IsOptional() @IsBoolean()
  locationConsent?: boolean;

  @IsOptional() @IsNumber() @Min(-90) @Max(90)
  latitude?: number;

  @IsOptional() @IsNumber() @Min(-180) @Max(180)
  longitude?: number;
}