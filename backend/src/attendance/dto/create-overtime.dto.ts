import { IsDateString, IsString, MaxLength, MinLength } from 'class-validator';
export class CreateOvertimeDto {
 @IsDateString() workDate!: string;
 @IsDateString() startAt!: string;
 @IsDateString() endAt!: string;
 @IsString() @MinLength(5) @MaxLength(1000) reason!: string;
}