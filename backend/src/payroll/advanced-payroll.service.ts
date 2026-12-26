import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSalaryComponentDto } from './dto/create-salary-component.dto';
import { CreateLoanDto } from './dto/create-loan.dto';
import { CreateReimbursementDto } from './dto/create-reimbursement.dto';
import { DecidePayrollRequestDto } from './dto/decide-payroll-request.dto';
import { UpsertStatutoryConfigDto } from './dto/upsert-statutory-config.dto';

const HR_ROLES = ['Super Admin','HR Admin','HR Executive','Accounts'];
@Injectable()
export class AdvancedPayrollService {
 constructor(private readonly prisma: PrismaService) {}
 private async employee(actor: AuthenticatedUser) {
  const employee=await this.prisma.employee.findUnique({where:{userId:actor.userId},select:{id:true,employmentStatus:true}});
  if(!employee||employee.employmentStatus!=='ACTIVE') throw new ForbiddenException('Active employee profile is required');
  return employee;
 }
 private manager(actor: AuthenticatedUser){return actor.roles.some(r=>HR_ROLES.includes(r));}
 async listComponents(){return this.prisma.salaryComponent.findMany({where:{isActive:true},orderBy:[{sortOrder:'asc'},{name:'asc'}]});}
 async createComponent(dto:CreateSalaryComponentDto,actor:AuthenticatedUser){
  const code=dto.code.trim().toUpperCase();
  try {
   const row=await this.prisma.salaryComponent.create({data:{code,name:dto.name.trim(),componentType:dto.componentType,calculationType:dto.calculationType,defaultAmount:new Prisma.Decimal(dto.defaultAmount),isTaxable:dto.isTaxable,sortOrder:dto.sortOrder}});
   await this.prisma.auditLog.create({data:{actorUserId:actor.userId,action:'PAYROLL_COMPONENT_CREATED',entityType:'SalaryComponent',entityId:row.id}});
   return row;
  }catch(e){if(e instanceof Prisma.PrismaClientKnownRequestError&&e.code==='P2002')throw new ConflictException('Salary component code already exists');throw e;}
 }
 async assignStructureComponents(employeeId:string,items:Array<{componentId:string;amount:number}>,actor:AuthenticatedUser){
  const structure=await this.prisma.salaryStructure.findFirst({where:{employeeId,isActive:true},orderBy:{effectiveFrom:'desc'}});
  if(!structure)throw new NotFoundException('Active salary structure not found');
  const ids=items.map(x=>x.componentId);
  if(new Set(ids).size!==ids.length)throw new BadRequestException('Duplicate salary components are not allowed');
  const components=ids.length?await this.prisma.salaryComponent.findMany({where:{id:{in:ids},isActive:true}}):[];
  if(components.length!==ids.length)throw new BadRequestException('One or more salary components are invalid or inactive');
  for(const item of items){if(!Number.isFinite(item.amount)||item.amount<0||item.amount>100000000)throw new BadRequestException('Component amount must be between 0 and 100000000');}
  return this.prisma.$transaction(async tx=>{
   await tx.salaryStructureComponent.deleteMany({where:{salaryStructureId:structure.id}});
   if(items.length)await tx.salaryStructureComponent.createMany({data:items.map(item=>({salaryStructureId:structure.id,componentId:item.componentId,amount:new Prisma.Decimal(item.amount)}))});
   await tx.auditLog.create({data:{actorUserId:actor.userId,action:'SALARY_COMPONENTS_ASSIGNED',entityType:'SalaryStructure',entityId:structure.id,metadata:{employeeId,count:items.length}}});
   return tx.salaryStructureComponent.findMany({where:{salaryStructureId:structure.id},include:{component:true},orderBy:{component:{sortOrder:'asc'}}});
  });
 }
 async getStructureComponents(employeeId:string){
  const structure=await this.prisma.salaryStructure.findFirst({where:{employeeId,effectiveFrom:{lte:new Date()}},orderBy:{effectiveFrom:'desc'}});
  if(!structure)throw new NotFoundException('Salary structure not found');
  return this.prisma.salaryStructureComponent.findMany({where:{salaryStructureId:structure.id},include:{component:true},orderBy:{component:{sortOrder:'asc'}}});
 }
 async createLoan(dto:CreateLoanDto,actor:AuthenticatedUser){
  const emp=await this.employee(actor);
  const principal=new Prisma.Decimal(dto.principal), installment=new Prisma.Decimal(dto.monthlyInstallment);
  if(installment.gt(principal))throw new BadRequestException('Monthly installment cannot exceed principal');
  const date=new Date(dto.startDate.slice(0,10)+'T00:00:00.000Z');
  if(Number.isNaN(date.getTime()))throw new BadRequestException('Invalid start date');
  return this.prisma.$transaction(async tx=>{
   const row=await tx.employeeLoan.create({data:{employeeId:emp.id,loanType:dto.loanType,principal,outstanding:principal,monthlyInstallment:installment,startMonth:date.getUTCMonth()+1,startYear:date.getUTCFullYear(),notes:dto.notes?.trim()||null,requestedById:actor.userId}});
   await tx.auditLog.create({data:{actorUserId:actor.userId,action:'PAYROLL_LOAN_REQUESTED',entityType:'EmployeeLoan',entityId:row.id}});
   return row;
  });
 }
 async listLoans(actor:AuthenticatedUser){
  const emp= this.manager(actor)?null:await this.employee(actor);
  return this.prisma.employeeLoan.findMany({where:emp?{employeeId:emp.id}:undefined,orderBy:{createdAt:'desc'},take:300});
 }
 async decideLoan(id:string,dto:DecidePayrollRequestDto,actor:AuthenticatedUser){
  return this.prisma.$transaction(async tx=>{
   const row=await tx.employeeLoan.findUnique({where:{id}});
   if(!row)throw new NotFoundException('Loan request not found');
   if(row.status!=='PENDING')throw new ConflictException('Only pending loan requests can be reviewed');
   const changed=await tx.employeeLoan.updateMany({where:{id,status:'PENDING'},data:{status:dto.status,approvedById:actor.userId,approvedAt:new Date()}});
   if(changed.count!==1)throw new ConflictException('Request status changed; refresh and retry');
   await tx.auditLog.create({data:{actorUserId:actor.userId,action:'PAYROLL_LOAN_'+dto.status,entityType:'EmployeeLoan',entityId:id,metadata:{note:dto.note}}});
   return tx.employeeLoan.findUniqueOrThrow({where:{id}});
  });
 }
 async createReimbursement(dto:CreateReimbursementDto,actor:AuthenticatedUser){
  const emp=await this.employee(actor);
  const date=new Date(dto.expenseDate.slice(0,10)+'T00:00:00.000Z');
  if(Number.isNaN(date.getTime()))throw new BadRequestException('Invalid expense date');
  return this.prisma.$transaction(async tx=>{
   const row=await tx.reimbursement.create({data:{employeeId:emp.id,category:dto.category,description:dto.description.trim(),amount:new Prisma.Decimal(dto.amount),expenseDate:date,requestedById:actor.userId}});
   await tx.auditLog.create({data:{actorUserId:actor.userId,action:'PAYROLL_REIMBURSEMENT_SUBMITTED',entityType:'Reimbursement',entityId:row.id}});
   return row;
  });
 }
 async listReimbursements(actor:AuthenticatedUser){
  const emp=this.manager(actor)?null:await this.employee(actor);
  return this.prisma.reimbursement.findMany({where:emp?{employeeId:emp.id}:undefined,orderBy:{createdAt:'desc'},take:300});
 }
 async decideReimbursement(id:string,dto:DecidePayrollRequestDto,actor:AuthenticatedUser){
  return this.prisma.$transaction(async tx=>{
   const row=await tx.reimbursement.findUnique({where:{id}});
   if(!row)throw new NotFoundException('Reimbursement not found');
   if(row.status!=='PENDING')throw new ConflictException('Only pending reimbursements can be reviewed');
   const changed=await tx.reimbursement.updateMany({where:{id,status:'PENDING'},data:{status:dto.status,reviewedById:actor.userId,reviewedAt:new Date(),reviewNote:dto.note?.trim()||null}});
   if(changed.count!==1)throw new ConflictException('Request status changed; refresh and retry');
   await tx.auditLog.create({data:{actorUserId:actor.userId,action:'PAYROLL_REIMBURSEMENT_'+dto.status,entityType:'Reimbursement',entityId:id}});
   return tx.reimbursement.findUniqueOrThrow({where:{id}});
  });
 }
 async listStatutory(){return this.prisma.statutoryPayrollConfig.findMany({orderBy:[{code:'asc'},{effectiveFrom:'desc'}]});}
 async upsertStatutory(dto:UpsertStatutoryConfigDto,actor:AuthenticatedUser){
  const from=new Date(dto.effectiveFrom.slice(0,10)+'T00:00:00.000Z');
  const to=dto.effectiveTo?new Date(dto.effectiveTo.slice(0,10)+'T00:00:00.000Z'):null;
  if(to&&to<from)throw new BadRequestException('Effective end date must be on or after start date');
  const rates=[dto.employeeRate,dto.employerRate].filter((v):v is number=>v!==undefined);
  if(rates.some(v=>v<0||v>100))throw new BadRequestException('Rates must be between 0 and 100 percent');
  return this.prisma.$transaction(async tx=>{
   const row=await tx.statutoryPayrollConfig.create({data:{code:dto.code,displayName:dto.displayName.trim(),enabled:dto.enabled,employeeRate:dto.employeeRate===undefined?undefined:new Prisma.Decimal(dto.employeeRate),employerRate:dto.employerRate===undefined?undefined:new Prisma.Decimal(dto.employerRate),wageCeiling:dto.wageCeiling===undefined?undefined:new Prisma.Decimal(dto.wageCeiling),effectiveFrom:from,effectiveTo:to,notes:dto.notes?.trim()||null,reviewedById:actor.userId,reviewedAt:new Date()}});
   await tx.auditLog.create({data:{actorUserId:actor.userId,action:'STATUTORY_PAYROLL_CONFIG_CREATED',entityType:'StatutoryPayrollConfig',entityId:row.id,metadata:{code:dto.code,effectiveFrom:dto.effectiveFrom}}});
   return row;
  });
 }
}