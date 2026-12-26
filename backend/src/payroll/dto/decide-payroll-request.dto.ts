import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
export class DecidePayrollRequestDto {
 @IsIn(['APPROVED','REJECTED']) status!: string;
 @IsOptional() @IsString() @MaxLength(500) note?: string;
}