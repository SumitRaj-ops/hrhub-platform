import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAssetDto } from './dto/create-asset.dto';
import { AssignAssetDto } from './dto/assign-asset.dto';
import { UpdateAssetStatusDto } from './dto/update-asset-status.dto';
const STATUSES=['AVAILABLE','ASSIGNED','MAINTENANCE','RETIRED'];
@Injectable()
export class AssetsService {
  constructor(private readonly prisma:PrismaService) {}
  list(){return this.prisma.asset.findMany({include:{assignedTo:{select:{id:true,employeeCode:true,firstName:true,lastName:true,department:{select:{name:true}}}},createdBy:{select:{email:true}}},orderBy:[{status:'asc'},{name:'asc'}],take:500});}
  async create(dto:CreateAssetDto,actor:AuthenticatedUser){
    if(dto.purchaseCost!==undefined&&(!Number.isFinite(dto.purchaseCost)||dto.purchaseCost<0))throw new BadRequestException('Invalid purchase cost');
    try{return await this.prisma.$transaction(async tx=>{
      const row=await tx.asset.create({data:{assetCode:dto.assetCode.trim(),name:dto.name.trim(),category:dto.category,serialNumber:dto.serialNumber?.trim()||null,purchaseDate:dto.purchaseDate?new Date(dto.purchaseDate.slice(0,10)+'T00:00:00.000Z'):undefined,purchaseCost:dto.purchaseCost===undefined?undefined:new Prisma.Decimal(dto.purchaseCost),notes:dto.notes?.trim(),createdById:actor.userId}});
      await tx.assetHistory.create({data:{assetId:row.id,actorUserId:actor.userId,action:'CREATED',toStatus:row.status,note:'Asset registered'}});
      await tx.auditLog.create({data:{actorUserId:actor.userId,action:'ASSET_CREATED',entityType:'Asset',entityId:row.id,metadata:{assetCode:row.assetCode,category:row.category}}});return row;
    });}catch(e){if(e instanceof Prisma.PrismaClientKnownRequestError&&e.code==='P2002')throw new ConflictException('Asset code or serial number already exists');throw e;}
  }
  async assign(id:string,dto:AssignAssetDto,actor:AuthenticatedUser){
    return this.prisma.$transaction(async tx=>{
      const asset=await tx.asset.findUnique({where:{id}});if(!asset)throw new NotFoundException('Asset not found');
      if(asset.status==='RETIRED'||asset.status==='MAINTENANCE')throw new ConflictException('This asset cannot be assigned in its current status');
      let employeeId:string|null=null;
      if(dto.employeeId){const employee=await tx.employee.findUnique({where:{id:dto.employeeId},select:{id:true,userId:true,firstName:true,lastName:true,employmentStatus:true}});if(!employee||employee.employmentStatus==='EXITED')throw new BadRequestException('Active employee not found');employeeId=employee.id;}
      const status=employeeId?'ASSIGNED':'AVAILABLE';
      const updated=await tx.asset.update({where:{id},data:{assignedToId:employeeId,status}});
      await tx.assetHistory.create({data:{assetId:id,actorUserId:actor.userId,action:employeeId?'ASSIGNED':'UNASSIGNED',fromEmployeeId:asset.assignedToId,toEmployeeId:employeeId,fromStatus:asset.status,toStatus:status,note:dto.note?.trim()||null}});
      await tx.auditLog.create({data:{actorUserId:actor.userId,action:employeeId?'ASSET_ASSIGNED':'ASSET_UNASSIGNED',entityType:'Asset',entityId:id,metadata:{employeeId,note:dto.note?.trim()}}});
      if(employeeId&&dto.employeeId){const assigned=await tx.employee.findUnique({where:{id:employeeId},select:{userId:true}});if(assigned?.userId&&assigned.userId!==actor.userId){await tx.notification.create({data:{userId:assigned.userId,title:'Asset assigned to you',message:`${asset.name} (${asset.assetCode}) has been assigned to you.`,type:'ASSET',link:'/assets'}});}}
      return updated;
    });
  }
  history(id:string){return this.prisma.assetHistory.findMany({where:{assetId:id},include:{actor:{select:{email:true}}},orderBy:{createdAt:'desc'},take:100});}
  async updateStatus(id:string,dto:UpdateAssetStatusDto,actor:AuthenticatedUser){
    if(!STATUSES.includes(dto.status)||dto.status==='ASSIGNED')throw new BadRequestException('Invalid asset status');
    return this.prisma.$transaction(async tx=>{
      const asset=await tx.asset.findUnique({where:{id}});if(!asset)throw new NotFoundException('Asset not found');
      if(dto.status!=='AVAILABLE'&&asset.assignedToId)throw new ConflictException('Unassign the asset before maintenance or retirement');
      const updated=await tx.asset.update({where:{id},data:{status:dto.status}});
      await tx.assetHistory.create({data:{assetId:id,actorUserId:actor.userId,action:'STATUS_CHANGED',fromEmployeeId:asset.assignedToId,toEmployeeId:asset.assignedToId,fromStatus:asset.status,toStatus:dto.status,note:dto.note?.trim()||null}});
      await tx.auditLog.create({data:{actorUserId:actor.userId,action:'ASSET_STATUS_UPDATED',entityType:'Asset',entityId:id,metadata:{from:asset.status,to:dto.status,note:dto.note?.trim()}}});return updated;
    });
  }
}