import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';

const HR_ROLES = ['Super Admin', 'HR Admin', 'HR Executive', 'Department Manager', 'Field Supervisor'];

@Injectable()
export class NotificationsService {
 constructor(private readonly prisma:PrismaService){}

 async inbox(user:AuthenticatedUser){
  const [items,unreadCount]=await Promise.all([
   this.prisma.notification.findMany({where:{userId:user.userId},orderBy:{createdAt:'desc'},take:100}),
   this.prisma.notification.count({where:{userId:user.userId,readAt:null}})
  ]);
  return {items,unreadCount};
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
  const role=user.roles?.some(r=>HR_ROLES.includes(r))?'HR':'EMPLOYEES';
  return this.prisma.announcement.findMany({where:{isPublished:true,publishedAt:{lte:new Date()},OR:[{expiresAt:null},{expiresAt:{gt:new Date()}}],audience:{in:['ALL',role]}},orderBy:{publishedAt:'desc'},take:100,include:{createdBy:{select:{email:true}}}});
 }

 private async notifyAnnouncement(announcementId:string,title:string,message:string,audience:string,actorUserId:string){
  const recipients=await this.prisma.user.findMany({
   where:{status:'ACTIVE',id:{not:actorUserId}},
   select:{id:true,userRoles:{select:{role:{select:{name:true}}}}},
  });
  const eligible=recipients.filter((recipient)=>{
   if(audience==='ALL')return true;
   const isHr=recipient.userRoles.some((item)=>HR_ROLES.includes(item.role.name));
   return audience==='HR'?isHr:!isHr;
  });
  if(eligible.length){
   await this.prisma.notification.createMany({
    data:eligible.map((recipient)=>({userId:recipient.id,title:'New announcement: '+title,message,type:'ANNOUNCEMENT',link:'/notifications'})),
   });
  }
  return {notified:eligible.length};
 }

 async createAnnouncement(dto:CreateAnnouncementDto,user:AuthenticatedUser){
  const publishNow=dto.publishNow!==false;
  const row=await this.prisma.announcement.create({data:{title:dto.title.trim(),message:dto.message.trim(),audience:dto.audience||'ALL',expiresAt:dto.expiresAt?new Date(dto.expiresAt):undefined,isPublished:publishNow,publishedAt:publishNow?new Date():null,createdById:user.userId}});
  await this.prisma.auditLog.create({data:{actorUserId:user.userId,action:publishNow?'ANNOUNCEMENT_PUBLISHED':'ANNOUNCEMENT_DRAFTED',entityType:'Announcement',entityId:row.id,metadata:{audience:row.audience}}});
  if(publishNow)await this.notifyAnnouncement(row.id,row.title,row.message,row.audience,user.userId);
  return row;
 }

 async publish(id:string,user:AuthenticatedUser){
  const row=await this.prisma.announcement.findUnique({where:{id}});
  if(!row)throw new NotFoundException('Announcement not found');
  if(row.isPublished)return row;
  const updated=await this.prisma.announcement.update({where:{id},data:{isPublished:true,publishedAt:new Date()}});
  await this.prisma.auditLog.create({data:{actorUserId:user.userId,action:'ANNOUNCEMENT_PUBLISHED',entityType:'Announcement',entityId:id}});
  await this.notifyAnnouncement(updated.id,updated.title,updated.message,updated.audience,user.userId);
  return updated;
 }
}
