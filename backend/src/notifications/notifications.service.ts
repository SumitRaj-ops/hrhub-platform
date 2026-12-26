import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';
@Injectable()
export class NotificationsService {
 constructor(private readonly prisma:PrismaService){}
 async inbox(user:AuthenticatedUser){
  const [items,unreadCount]=await Promise.all([
   this.prisma.notification.findMany({where:{userId:user.userId},orderBy:{createdAt:'desc'},take:100}),
   this.prisma.notification.count({where:{userId:user.userId,readAt:null}})
  ]);return {items,unreadCount};
 }
 async markRead(id:string,user:AuthenticatedUser){
  const row=await this.prisma.notification.findUnique({where:{id}});
  if(!row)throw new NotFoundException('Notification not found');
  if(row.userId!==user.userId)throw new ForbiddenException('Not your notification');
  return this.prisma.notification.update({where:{id},data:{readAt:row.readAt||new Date()}});
 }
 async markAllRead(user:AuthenticatedUser){
  const result=await this.prisma.notification.updateMany({where:{userId:user.userId,readAt:null},data:{readAt:new Date()}});
  return {updated:result.count};
 }
 async announcements(user:AuthenticatedUser){
  const role=user.roles?.some(r=>['Super Admin','HR Admin','HR Executive','Department Manager','Field Supervisor'].includes(r))?'HR':'EMPLOYEES';
  return this.prisma.announcement.findMany({where:{isPublished:true,publishedAt:{lte:new Date()},OR:[{expiresAt:null},{expiresAt:{gt:new Date()}}],audience:{in:['ALL',role]}},orderBy:{publishedAt:'desc'},take:100,include:{createdBy:{select:{email:true}}}});
 }
 async createAnnouncement(dto:CreateAnnouncementDto,user:AuthenticatedUser){
  const publishNow=dto.publishNow!==false;
  const row=await this.prisma.announcement.create({data:{title:dto.title.trim(),message:dto.message.trim(),audience:dto.audience||'ALL',expiresAt:dto.expiresAt?new Date(dto.expiresAt):undefined,isPublished:publishNow,publishedAt:publishNow?new Date():null,createdById:user.userId}});
  await this.prisma.auditLog.create({data:{actorUserId:user.userId,action:publishNow?'ANNOUNCEMENT_PUBLISHED':'ANNOUNCEMENT_DRAFTED',entityType:'Announcement',entityId:row.id,metadata:{audience:row.audience}}});
  return row;
 }
 async publish(id:string,user:AuthenticatedUser){
  const row=await this.prisma.announcement.findUnique({where:{id}});if(!row)throw new NotFoundException('Announcement not found');
  const updated=await this.prisma.announcement.update({where:{id},data:{isPublished:true,publishedAt:new Date()}});
  await this.prisma.auditLog.create({data:{actorUserId:user.userId,action:'ANNOUNCEMENT_PUBLISHED',entityType:'Announcement',entityId:id}});
  return updated;
 }
}