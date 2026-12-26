import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, Max, Min } from 'class-validator';
export class UpdateAttendancePolicyDto {
 @IsInt() @Min(60) @Max(1440) standardWorkMinutes!: number;
 @IsInt() @Min(0) @Max(720) overtimeThresholdMinutes!: number;
 @IsArray() @ArrayMinSize(0) @ArrayMaxSize(7) @IsInt({each:true}) @Min(0,{each:true}) @Max(6,{each:true}) weeklyOffDays!: number[];
 @IsInt() @Min(1) @Max(60) regularizationWindowDays!: number;
 @IsInt() @Min(1) @Max(365) compOffValidityDays!: number;
}