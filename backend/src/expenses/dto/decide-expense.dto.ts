import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
export class DecideExpenseDto {
  @IsIn(['APPROVED','REJECTED'])
  status!: string;
  @IsOptional() @IsString() @MaxLength(1000)
  decisionNote?: string;
}