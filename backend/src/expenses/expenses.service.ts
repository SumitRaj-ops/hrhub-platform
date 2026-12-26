import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';
import { Prisma } from '@prisma/client';
import { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { DecideExpenseDto } from './dto/decide-expense.dto';
const MANAGER_ROLES=['Super Admin','HR Admin','HR Executive','Department Manager','Field Supervisor'];
@Injectable()
export class ExpensesService {
  private readonly s3?: S3Client;
  private readonly bucket = process.env.NEON_STORAGE_BUCKET || 'hrhub-employee-documents';
  constructor(private readonly prisma:PrismaService) {
    const endpoint=process.env.NEON_STORAGE_ENDPOINT;
    const accessKeyId=process.env.NEON_STORAGE_ACCESS_KEY_ID;
    const secretAccessKey=process.env.NEON_STORAGE_SECRET_ACCESS_KEY;
    if(endpoint&&accessKeyId&&secretAccessKey) this.s3=new S3Client({endpoint,region:process.env.NEON_STORAGE_REGION||'us-east-2',forcePathStyle:true,credentials:{accessKeyId,secretAccessKey}});
  }
  private isManager(actor:AuthenticatedUser){return actor.roles.some(r=>MANAGER_ROLES.includes(r)||r==='Accounts');}
  async list(actor:AuthenticatedUser) {
    const manager=actor.roles.some(r=>MANAGER_ROLES.includes(r)||r==='Accounts');
    const employee=await this.prisma.employee.findUnique({where:{userId:actor.userId},select:{id:true}});
    if(!manager&&!employee) throw new ForbiddenException('Employee profile is not linked to this account');
    const rows=await this.prisma.expense.findMany({where:manager?undefined:{employeeId:employee!.id},include:{employee:{select:{id:true,employeeCode:true,firstName:true,lastName:true,department:{select:{name:true}}}},submittedBy:{select:{email:true}},reviewedBy:{select:{email:true}}},orderBy:[{createdAt:'desc'}],take:200});
    return rows.map(({receiptObjectKey,receiptMimeType,receiptSizeBytes,...row})=>({...row,hasReceipt:Boolean(receiptObjectKey),receiptMimeType,receiptSizeBytes}));
  }
  async create(dto:CreateExpenseDto,actor:AuthenticatedUser) {
    const employee=await this.prisma.employee.findUnique({where:{userId:actor.userId},select:{id:true,managerId:true,employmentStatus:true}});
    if(!employee||employee.employmentStatus==='EXITED') throw new ForbiddenException('Active employee profile is required to submit an expense');
    const amount=new Prisma.Decimal(dto.amount);
    if(!amount.isFinite()||amount.lte(0)) throw new BadRequestException('Amount must be greater than zero');
    return this.prisma.$transaction(async tx=>{
      const row=await tx.expense.create({data:{employeeId:employee.id,submittedById:actor.userId,category:dto.category,description:dto.description.trim(),amount,expenseDate:new Date(dto.expenseDate.slice(0,10)+'T00:00:00.000Z')}});
      await tx.auditLog.create({data:{actorUserId:actor.userId,action:'EXPENSE_SUBMITTED',entityType:'Expense',entityId:row.id,metadata:{amount:dto.amount,category:dto.category}}});
      if(employee.managerId){
        const manager=await tx.employee.findUnique({where:{id:employee.managerId},select:{userId:true}});
        if(manager?.userId&&manager.userId!==actor.userId){
          await tx.notification.create({data:{userId:manager.userId,title:'New expense submitted',message:`A team member submitted a ${dto.category} expense for review.`,type:'EXPENSE',link:'/expenses'}});
        }
      }
      return row;
    });
  }
  async uploadReceipt(id:string,file:{buffer:Buffer;size:number;mimetype:string},actor:AuthenticatedUser){
    if(!this.s3) throw new ServiceUnavailableException('Private document storage is not configured on the API');
    if(!file?.buffer||!Number.isInteger(file.size)||file.size<=0||file.buffer.length!==file.size) throw new BadRequestException('Uploaded receipt is empty or invalid');
    if(file.size>5*1024*1024) throw new BadRequestException('Receipt size must not exceed 5 MB');
    const pdf=file.mimetype==='application/pdf'&&file.buffer.subarray(0,5).toString('ascii')==='%PDF-';
    const png=file.mimetype==='image/png'&&file.buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
    const jpg=file.mimetype==='image/jpeg'&&file.buffer.length>=3&&file.buffer[0]===255&&file.buffer[1]===216&&file.buffer[2]===255;
    if(!pdf&&!png&&!jpg) throw new BadRequestException('Only valid PDF, JPG or PNG receipts are allowed');
    const row=await this.prisma.expense.findUnique({where:{id},select:{id:true,employeeId:true,receiptObjectKey:true}});
    if(!row) throw new NotFoundException('Expense not found');
    const employee=await this.prisma.employee.findUnique({where:{userId:actor.userId},select:{id:true}});
    if(!this.isManager(actor)&&employee?.id!==row.employeeId) throw new ForbiddenException('You can only upload receipts for your own expenses');
    const ext=pdf?'pdf':png?'png':'jpg'; const key='expenses/'+id+'/'+randomUUID()+'.'+ext;
    await this.s3.send(new PutObjectCommand({Bucket:this.bucket,Key:key,Body:file.buffer,ContentType:file.mimetype,ContentLength:file.size,ServerSideEncryption:'AES256'}));
    try {
      const updated=await this.prisma.$transaction(async tx=>{
        const result=await tx.expense.update({where:{id},data:{receiptObjectKey:key,receiptMimeType:file.mimetype,receiptSizeBytes:file.size},select:{id:true}});
        await tx.auditLog.create({data:{actorUserId:actor.userId,action:'EXPENSE_RECEIPT_UPLOADED',entityType:'Expense',entityId:id,metadata:{mimeType:file.mimetype,sizeBytes:file.size}}}); return result;
      });
      if(row.receiptObjectKey) await this.s3.send(new DeleteObjectCommand({Bucket:this.bucket,Key:row.receiptObjectKey})).catch(()=>undefined);
      return {...updated,hasReceipt:true};
    } catch(error) { await this.s3.send(new DeleteObjectCommand({Bucket:this.bucket,Key:key})).catch(()=>undefined); throw error; }
  }
  async downloadReceipt(id:string,actor:AuthenticatedUser){
    if(!this.s3) throw new ServiceUnavailableException('Private document storage is not configured on the API');
    const row=await this.prisma.expense.findUnique({where:{id},select:{id:true,employeeId:true,receiptObjectKey:true,receiptMimeType:true}});
    if(!row) throw new NotFoundException('Expense not found');
    const employee=await this.prisma.employee.findUnique({where:{userId:actor.userId},select:{id:true}});
    if(!this.isManager(actor)&&employee?.id!==row.employeeId) throw new ForbiddenException('You can only view receipts for your own expenses');
    if(!row.receiptObjectKey||!row.receiptMimeType) throw new NotFoundException('No receipt is attached to this expense');
    const result=await this.s3.send(new GetObjectCommand({Bucket:this.bucket,Key:row.receiptObjectKey}));
    if(!result.Body) throw new NotFoundException('Receipt file not found in storage');
    const ext=row.receiptMimeType==='application/pdf'?'pdf':row.receiptMimeType==='image/png'?'png':'jpg';
    return {body:result.Body,mimeType:row.receiptMimeType,fileName:'expense-receipt-'+id+'.'+ext};
  }
  async decide(id:string,dto:DecideExpenseDto,actor:AuthenticatedUser) {
    return this.prisma.$transaction(async tx=>{
      const row=await tx.expense.findUnique({where:{id},include:{submittedBy:{select:{id:true}}}});
      if(!row) throw new NotFoundException('Expense not found');
      if(row.status!=='PENDING') throw new ConflictException('Only pending expenses can be approved or rejected');
      const changed=await tx.expense.updateMany({where:{id,status:'PENDING'},data:{status:dto.status,decisionNote:dto.decisionNote?.trim()||null,reviewedById:actor.userId,reviewedAt:new Date()}});
      if(changed.count!==1) throw new ConflictException('Expense status changed; refresh and try again');
      const updated=await tx.expense.findUniqueOrThrow({where:{id}});
      await tx.auditLog.create({data:{actorUserId:actor.userId,action:'EXPENSE_'+dto.status,entityType:'Expense',entityId:id}});
      await tx.notification.create({data:{userId:row.submittedById,title:dto.status==='APPROVED'?'Expense approved':'Expense rejected',message:dto.decisionNote?.trim()||`Your ${row.category} expense request was ${dto.status.toLowerCase()}.`,type:'EXPENSE',link:'/expenses'}});
      return updated;
    });
  }
  async markPaid(id:string,actor:AuthenticatedUser) {
    return this.prisma.$transaction(async tx=>{
      const row=await tx.expense.findUnique({where:{id},select:{id:true,status:true,submittedById:true,category:true}});
      if(!row) throw new NotFoundException('Expense not found');
      if(row.status!=='APPROVED') throw new ConflictException('Only approved expenses can be marked paid');
      const changed=await tx.expense.updateMany({where:{id,status:'APPROVED'},data:{status:'PAID',paidAt:new Date()}});
      if(changed.count!==1) throw new ConflictException('Expense status changed; refresh and try again');
      const updated=await tx.expense.findUniqueOrThrow({where:{id}});
      await tx.auditLog.create({data:{actorUserId:actor.userId,action:'EXPENSE_MARKED_PAID',entityType:'Expense',entityId:id}});
      await tx.notification.create({data:{userId:row.submittedById,title:'Expense reimbursed',message:`Your ${row.category} expense has been marked as paid.`,type:'EXPENSE',link:'/expenses'}});
      return updated;
    });
  }
}
