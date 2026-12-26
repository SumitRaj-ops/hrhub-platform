import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, Max, Min } from 'class-validator';
export class UpdateLeaveCalendarDto {
 @IsArray() @ArrayMinSize(0) @ArrayMaxSize(7) @IsInt({each:true}) @Min(0,{each:true}) @Max(6,{each:true}) weeklyOffDays!: number[];
}