import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthenticatedUser,CurrentUser } from '../auth/decorators/current-user.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';
import { NotificationsService } from './notifications.service';
@Controller()
@UseGuards(JwtAuthGuard,RolesGuard,PermissionsGuard)
export class NotificationsController {
 constructor(private readonly service:NotificationsService){}
 @Get('notifications') @Permissions('notification.read.own') inbox(@CurrentUser() user:AuthenticatedUser){return this.service.inbox(user);}
 @Patch('notifications/:id/read') @Permissions('notification.read.own') read(@Param('id',ParseUUIDPipe) id:string,@CurrentUser() user:AuthenticatedUser){return this.service.markRead(id,user);}
 @Patch('notifications/read-all') @Permissions('notification.read.own') readAll(@CurrentUser() user:AuthenticatedUser){return this.service.markAllRead(user);}
 @Get('announcements') @Permissions('announcement.read') announcements(@CurrentUser() user:AuthenticatedUser){return this.service.announcements(user);}
 @Post('announcements') @Roles('Super Admin','HR Admin','HR Executive') @Permissions('announcement.manage') create(@Body() dto:CreateAnnouncementDto,@CurrentUser() user:AuthenticatedUser){return this.service.createAnnouncement(dto,user);}
 @Patch('announcements/:id/publish') @Roles('Super Admin','HR Admin','HR Executive') @Permissions('announcement.manage') publish(@Param('id',ParseUUIDPipe) id:string,@CurrentUser() user:AuthenticatedUser){return this.service.publish(id,user);}
}