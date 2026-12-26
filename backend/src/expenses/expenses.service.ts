import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { DecideExpenseDto } from './dto/decide-expense.dto';
const MANAGER_ROLES=['Super Admin','HR Admin','HR Executive','Department Manager','Field Supervisor'];
@Injectable()
export class ExpensesService {
  constructor(private readonly prisma:PrismaService) {}
  async list(actor:AuthenticatedUser) {
    const manager=actor.roles.some(r=>MANAGER_ROLES.includes(r)||r==='Accounts');
    const employee=await this.prisma.employee.findUnique({where:{userId:actor.userId},select:{id:true}});
    if(!manager&&!employee) throw new ForbiddenException('Employee profile is not linked to this account');
    return this.prisma.expense.findMany({
      where:manager?undefined:{employeeId:employee!.id},
      include:{employee:{select:{id:true,employeeCode:true,firstName:true,lastName:true,department:{select:{name:true}}}},submittedBy:{select:{email:true}},reviewedBy:{select:{email:true}}},
      orderBy:[{createdAt:'desc'}],take:200,
    });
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
