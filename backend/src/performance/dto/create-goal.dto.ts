import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateGoalDto {
  @IsString() @MinLength(2) @MaxLength(160) title!: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsOptional() @IsString() @MaxLength(500) target?: string;
}
