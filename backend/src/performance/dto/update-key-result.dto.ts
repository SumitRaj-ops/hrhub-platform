import { IsIn, IsNumber, IsOptional, Min } from 'class-validator';

export class UpdateKeyResultDto {
  @IsNumber() @Min(0) currentValue!: number;
  @IsOptional() @IsIn(['IN_PROGRESS','ACHIEVED','AT_RISK','CANCELLED']) status?: string;
}
