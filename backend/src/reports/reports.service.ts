import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
@Injectable()
export class ReportsService {
 constructor(private readonly prisma:PrismaService){}
 async overview(_user:AuthenticatedUser){
  const now=new Date();
  const startOfMonth=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1));
  const last30Days=new Date(now.getTime()-30*24*60*60*1000);
  const [employeeTotal,employeesByStatus,departments,attendanceByStatus,attendanceCount,leaveByStatus,leavePending,payrollRuns,expensesByStatus,assetsByStatus,tasksByStatus,openJobs,candidates] = await Promise.all([
   this.prisma.employee.count(),
   this.prisma.employee.groupBy({by:['employmentStatus'],_count:{_all:true}}),
   this.prisma.department.count({where:{isActive:true}}),
   this.prisma.attendance.groupBy({by:['status'],where:{workDate:{gte:last30Days}},_count:{_all:true}}),
   this.prisma.attendance.count({where:{workDate:{gte:last30Days}}}),
   this.prisma.leaveRequest.groupBy({by:['status'],_count:{_all:true}}),
   this.prisma.leaveRequest.count({where:{status:'PENDING'}}),
   this.prisma.payrollRun.findMany({orderBy:[{year:'desc'},{month:'desc'}],take:12,select:{id:true,month:true,year:true,status:true,employeeCount:true,totalGross:true,totalDeductions:true,totalNet:true,paidAt:true}}),
   this.prisma.expense.groupBy({by:['status'],_count:{_all:true},_sum:{amount:true}}),
   this.prisma.asset.groupBy({by:['status'],_count:{_all:true}}),
   this.prisma.task.groupBy({by:['status'],_count:{_all:true}}),
   this.prisma.jobOpening.count({where:{status:'OPEN'}}),
   this.prisma.candidate.count()
  ]);
  return {
   generatedAt:now.toISOString(),
   period:{attendanceFrom:last30Days.toISOString(),monthStart:startOfMonth.toISOString()},
   employees:{total:employeeTotal,byStatus:employeesByStatus.map(x=>({status:x.employmentStatus,count:x._count._all})),active:employeesByStatus.filter(x=>x.employmentStatus==='ACTIVE').reduce((n,x)=>n+x._count._all,0),departments},
   attendance:{last30Days:attendanceCount,byStatus:attendanceByStatus.map(x=>({status:x.status,count:x._count._all}))},
   leave:{pending:leavePending,byStatus:leaveByStatus.map(x=>({status:x.status,count:x._count._all}))},
   payroll:{recentRuns:payrollRuns.map(x=>({id:x.id,month:x.month,year:x.year,status:x.status,employeeCount:x.employeeCount,gross:Number(x.totalGross),deductions:Number(x.totalDeductions),net:Number(x.totalNet),paidAt:x.paidAt}))},
   expenses:{byStatus:expensesByStatus.map(x=>({status:x.status,count:x._count._all,total:Number(x._sum.amount||0)}))},
   assets:{byStatus:assetsByStatus.map(x=>({status:x.status,count:x._count._all}))},
   tasks:{byStatus:tasksByStatus.map(x=>({status:x.status,count:x._count._all}))},
   recruitment:{openJobs:openJobs,totalCandidates:candidates}
  };
 }
}