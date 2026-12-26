import { IsDateString, IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class CreateTaskDto {
  @IsString() @MinLength(3) @MaxLength(160)
  title!: string;

  @IsOptional() @IsString() @MaxLength(3000)
  description?: string;

  @IsUUID()
  assignedToId!: string;

  @IsOptional() @IsDateString()
  dueDate?: string;

  @IsOptional() @IsIn(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
  priority?: string;
}
