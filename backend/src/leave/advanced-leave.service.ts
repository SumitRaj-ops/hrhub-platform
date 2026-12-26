import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { UpsertLeavePolicyDto } from './dto/upsert-leave-policy.dto';
import { UpdateLeaveCalendarDto } from './dto/update-leave-calendar.dto';
import { AdjustLeaveBalanceDto } from './dto/adjust-leave-balance.dto';
@Injectable()
export class AdvancedLeaveService {
 constructor(private readonly prisma:PrismaService){}
 private async employeeFor(userId:string){const e=await this.prisma.employee.findUnique({where:{userId},select:{id:true,employeeCode:true,firstName:true,lastName:true,dateOfJoining:true}});if(!e)throw new NotFoundException('Employee profile not linked');return e;}
 async policies(){return this.prisma.leavePolicy.findMany({orderBy:{leaveType:'asc'}});}
 async upsertPolicy(dto:UpsertLeavePolicyDto,user:AuthenticatedUser){
  return this.prisma.$transaction(async tx=>{
   const existing=await tx.leavePolicy.findUnique({where:{leaveType:dto.leaveType}});
   const row=await tx.leavePolicy.upsert({where:{leaveType:dto.leaveType},create:dto,update:dto});
   const latest=await tx.leavePolicyHistory.aggregate({where:{leaveType:dto.leaveType},_max:{version:true}});
   const version=(latest._max.version??0)+1;
   await tx.leavePolicyHistory.create({data:{leaveType:dto.leaveType,version,policySnapshot:{...dto},changedById:user.userId}});
   await tx.auditLog.create({data:{actorUserId:user.userId,action:'LEAVE_POLICY_UPDATED',entityType:'LeavePolicy',entityId:row.id,metadata:{leaveType:dto.leaveType,version,previousPolicy:existing??null}}});
   return {...row,version};
  });
 }
 async policyHistory(leaveType?:string){
  return this.prisma.leavePolicyHistory.findMany({
   where:leaveType?{leaveType:leaveType as any}:{},
   orderBy:[{leaveType:'asc'},{version:'desc'}],
   take:200
  });
 }
 async calendar(){return this.prisma.leaveCalendarSettings.upsert({where:{id:'default'},create:{id:'default'},update:{}});}
 async updateCalendar(dto:UpdateLeaveCalendarDto,user:AuthenticatedUser){const days=[...new Set(dto.weeklyOffDays)];if(days.length!==dto.weeklyOffDays.length)throw new BadRequestException('Weekly off days must be unique');const row=await this.prisma.leaveCalendarSettings.upsert({where:{id:'default'},create:{id:'default',weeklyOffDays:days},update:{weeklyOffDays:days}});await this.prisma.auditLog.create({data:{actorUserId:user.userId,action:'LEAVE_CALENDAR_UPDATED',entityType:'LeaveCalendarSettings',entityId:'default'}});return row;}
 private async balance(employeeId:string,joining:Date|null,leaveType:any,year:number,policy:any){
  const previous=await this.prisma.leaveBalance.findUnique({where:{employeeId_leaveType_year:{employeeId,leaveType,year:year-1}}});
  const carry=Math.min(Math.max(0,(previous?.openingBalance??0)+(previous?.carriedForward??0)+(previous?.accrued??0)+(previous?.adjustments??0)-(previous?.used??0)),policy?.carryForwardLimit??0);
  const currentYear=new Date().getUTCFullYear();const months=year>currentYear?0:joining&&joining.getUTCFullYear()===year?Math.max(0,new Date().getUTCMonth()-joining.getUTCMonth()+1):year===currentYear?new Date().getUTCMonth()+1:12;
  const accrued=policy?.accrualMethod==='ANNUAL'?(months>=12?(policy.annualEntitlement??0):0):(policy?.annualEntitlement??0)*months/12;
  const row=await this.prisma.leaveBalance.upsert({where:{employeeId_leaveType_year:{employeeId,leaveType,year}},create:{employeeId,leaveType,year,carriedForward:carry,accrued},update:{accrued}});
  return {...row,available:row.openingBalance+row.carriedForward+row.accrued+row.adjustments-row.used};
 }
 async myBalances(user:AuthenticatedUser){const employee=await this.employeeFor(user.userId);const year=new Date().getUTCFullYear();const policies=await this.prisma.leavePolicy.findMany({where:{isActive:true}});return Promise.all(policies.map(p=>this.balance(employee.id,employee.dateOfJoining,p.leaveType,year,p)));}
 async allBalances(){const year=new Date().getUTCFullYear();const [employees,policies]=await Promise.all([this.prisma.employee.findMany({where:{employmentStatus:{not:'EXITED'}},select:{id:true,employeeCode:true,firstName:true,lastName:true,dateOfJoining:true}}),this.prisma.leavePolicy.findMany({where:{isActive:true}})]);const result: any[]=[];for(const e of employees){for(const p of policies){const b=await this.balance(e.id,e.dateOfJoining,p.leaveType,year,p);result.push({...b,employee:{id:e.id,employeeCode:e.employeeCode,firstName:e.firstName,lastName:e.lastName}});}}return result;}
 async reconcileBalances(){
  const year=new Date().getUTCFullYear();
  const [employees,policies]=await Promise.all([
   this.prisma.employee.findMany({where:{employmentStatus:{not:'EXITED'}},select:{id:true,employeeCode:true,firstName:true,lastName:true,dateOfJoining:true}}),
   this.prisma.leavePolicy.findMany({where:{isActive:true}})
  ]);
  const differences:any[]=[];
  for(const employee of employees){
   for(const policy of policies){
    const row=await this.prisma.leaveBalance.findUnique({where:{employeeId_leaveType_year:{employeeId:employee.id,leaveType:policy.leaveType,year}}});
    const joiningYear=employee.dateOfJoining?.getUTCFullYear();
    const elapsedMonths=joiningYear!==undefined&&joiningYear>year?0:joiningYear===year?Math.max(0,new Date().getUTCMonth()+1-(employee.dateOfJoining?.getUTCMonth()??0)):new Date().getUTCMonth()+1;
    const expectedAccrued=policy.accrualMethod==='ANNUAL'?(elapsedMonths>=12?policy.annualEntitlement:0):policy.annualEntitlement*elapsedMonths/12;
    const previous=await this.prisma.leaveBalance.findUnique({where:{employeeId_leaveType_year:{employeeId:employee.id,leaveType:policy.leaveType,year:year-1}}});
    const previousAvailable=Math.max(0,(previous?.openingBalance??0)+(previous?.carriedForward??0)+(previous?.accrued??0)+(previous?.adjustments??0)-(previous?.used??0));
    const expectedCarry=Math.min(previousAvailable,policy.carryForwardLimit??0);
    const storedAccrued=row?.accrued??0;
    const storedCarry=row?.carriedForward??0;
    const accruedDifference=Number((expectedAccrued-storedAccrued).toFixed(4));
    const carryDifference=Number((expectedCarry-storedCarry).toFixed(4));
    if(Math.abs(accruedDifference)>0.01||Math.abs(carryDifference)>0.01||!row){
     differences.push({employee:{id:employee.id,employeeCode:employee.employeeCode,name:[employee.firstName,employee.lastName].filter(Boolean).join(' ')},leaveType:policy.leaveType,year,storedAccrued,expectedAccrued,accruedDifference,storedCarry,expectedCarry,carryDifference,balanceMissing:!row});
    }
   }
  }
  return {year,checkedEmployees:employees.length,checkedPolicies:policies.length,checkedBalances:employees.length*policies.length,differenceCount:differences.length,differences};
 }
 async adjust(dto:AdjustLeaveBalanceDto,user:AuthenticatedUser){const employee=await this.prisma.employee.findUnique({where:{id:dto.employeeId},select:{id:true,dateOfJoining:true}});if(!employee)throw new NotFoundException('Employee not found');const policy=await this.prisma.leavePolicy.findUnique({where:{leaveType:dto.leaveType}});const year=new Date().getUTCFullYear();const b=await this.balance(employee.id,employee.dateOfJoining,dto.leaveType,year,policy);const updated=await this.prisma.leaveBalance.update({where:{id:b.id},data:{adjustments:{increment:dto.amount}}});await this.prisma.auditLog.create({data:{actorUserId:user.userId,action:'LEAVE_BALANCE_ADJUSTED',entityType:'LeaveBalance',entityId:updated.id,metadata:{employeeId:employee.id,leaveType:dto.leaveType,amount:dto.amount,reason:dto.reason}}});return {...updated,available:updated.openingBalance+updated.carriedForward+updated.accrued+updated.adjustments-updated.used};}
}