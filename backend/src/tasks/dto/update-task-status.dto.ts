import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateTaskStatusDto {
  @IsIn(['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETED', 'CANCELLED'])
  status!: string;

  @IsOptional() @IsString() @MaxLength(1000)
  note?: string;
}
