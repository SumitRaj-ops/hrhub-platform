import { IsArray, IsBoolean, IsInt, IsOptional, IsString, MaxLength, Min, MinLength, ValidateNested, IsUrl } from 'class-validator';
import { Type } from 'class-transformer';

class CreateLessonDto {
  @IsString() @MinLength(2) @MaxLength(180) title!: string;
  @IsOptional() @IsString() @MaxLength(10000) content?: string;
  @IsOptional() @IsUrl({ require_tld: false }) resourceUrl?: string;
}
class CreateQuestionDto {
  @IsString() @MinLength(5) @MaxLength(1000) question!: string;
  @IsArray() @IsString({ each: true }) options!: string[];
  @IsInt() @Min(0) correctIndex!: number;
}
export class CreateCourseDto {
  @IsString() @MinLength(3) @MaxLength(180) title!: string;
  @IsOptional() @IsString() @MaxLength(3000) description?: string;
  @IsOptional() @IsString() @MaxLength(100) category?: string;
  @IsOptional() @IsString() @MaxLength(30) level?: string;
  @IsOptional() @IsBoolean() isPublished?: boolean;
  @IsArray() @ValidateNested({ each: true }) @Type(() => CreateLessonDto) lessons!: CreateLessonDto[];
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => CreateQuestionDto) questions?: CreateQuestionDto[];
}