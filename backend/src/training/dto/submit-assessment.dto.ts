import { IsArray, IsInt, Min } from 'class-validator';
export class SubmitAssessmentDto {
  @IsArray() @IsInt({ each: true }) @Min(0, { each: true }) answers!: number[];
}