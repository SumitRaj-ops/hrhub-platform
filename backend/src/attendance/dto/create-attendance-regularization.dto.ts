import { IsDateString, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
export class CreateAttendanceRegularizationDto {
 @IsDateString() workDate!: string;
 @IsOptional() @IsDateString() requestedCheckInAt?: string;
 @IsOptional() @IsDateString() requestedCheckOutAt?: string;
 @IsString() @MinLength(5) @MaxLength(1000) reason!: string;
}