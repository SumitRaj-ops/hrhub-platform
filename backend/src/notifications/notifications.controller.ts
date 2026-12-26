import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthenticatedUser,CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';
import { NotificationsService } from './notifications.service';
@Controller()
@UseGuards(JwtAuthGuard,RolesGuard)
export class NotificationsController {
 constructor(private readonly service:NotificationsService){}
 @Get('notifications') inbox(@CurrentUser() user:AuthenticatedUser){return this.service.inbox(user);}
 @Patch('notifications/:id/read') read(@Param('id',ParseUUIDPipe) id:string,@CurrentUser() user:AuthenticatedUser){return this.service.markRead(id,user);}
 @Patch('notifications/read-all') readAll(@CurrentUser() user:AuthenticatedUser){return this.service.markAllRead(user);}
 @Get('announcements') announcements(@CurrentUser() user:AuthenticatedUser){return this.service.announcements(user);}
 @Post('announcements') @Roles('Super Admin','HR Admin','HR Executive') create(@Body() dto:CreateAnnouncementDto,@CurrentUser() user:AuthenticatedUser){return this.service.createAnnouncement(dto,user);}
 @Patch('announcements/:id/publish') @Roles('Super Admin','HR Admin','HR Executive') publish(@Param('id',ParseUUIDPipe) id:string,@CurrentUser() user:AuthenticatedUser){return this.service.publish(id,user);}
}