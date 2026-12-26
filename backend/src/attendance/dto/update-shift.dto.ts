import { IsBoolean, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

export class UpdateShiftDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(80)
  name?: string;

  @IsOptional() @IsString() @MinLength(2) @MaxLength(20)
  code?: string;

  @IsOptional() @Matches(/^([01]\\d|2[0-3]):[0-5]\\d$/)
  startTime?: string;

  @IsOptional() @Matches(/^([01]\\d|2[0-3]):[0-5]\\d$/)
  endTime?: string;

  @IsOptional() @IsInt() @Min(0) @Max(240)
  graceMinutes?: number;

  @IsOptional() @IsInt() @Min(0) @Max(360)
  breakMinutes?: number;

  @IsOptional() @IsBoolean()
  isActive?: boolean;
}
