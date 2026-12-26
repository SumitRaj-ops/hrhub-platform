import { IsIn, IsISO8601, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
export class CreateAnnouncementDto {
 @IsString() @MinLength(3) @MaxLength(180) title!:string;
 @IsString() @MinLength(3) @MaxLength(10000) message!:string;
 @IsOptional() @IsIn(['ALL','EMPLOYEES','HR']) audience?:string;
 @IsOptional() @IsISO8601() expiresAt?:string;
 @IsOptional() @IsIn([true,false]) publishNow?:boolean;
}