import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateDesignationDto {
  @IsString() @MinLength(2) @MaxLength(100)
  title!: string;

  @IsString() @MinLength(2) @MaxLength(20)
  code!: string;

  @IsOptional() @IsString() @MaxLength(500)
  description?: string;
}