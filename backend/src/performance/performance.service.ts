import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { CreateGoalDto } from './dto/create-goal.dto';

const MANAGERS=['Super Admin','HR Admin','HR Executive','Department Manager'];
@Injectable()
export class PerformanceService {
  constructor(private readonly prisma:PrismaService) {}
  async list(user:AuthenticatedUser) {
    const manager=user.roles.some(r=>MANAGERS.includes(r));
    const employee=await this.prisma.employee.findUnique({where:{userId:user.userId},select:{id:true}});
    if(!manager&&!employee) throw new ForbiddenException('Employee profile is not linked');
    return this.prisma.performanceReview.findMany({
      where:manager?undefined:{employeeId:employee!.id},
      include:{employee:{select:{id:true,employeeCode:true,firstName:true,lastName:true,department:{select:{name:true}}}},reviewer:{select:{id:true,firstName:true,lastName:true}},goals:true},
      orderBy:{periodEnd:'desc'}
    });
  }
  async create(dto:CreateReviewDto,user:AuthenticatedUser) {
    if(new Date(dto.periodEnd)<new Date(dto.periodStart)) throw new BadRequestException('Review period end must be after start');
    const [employee,reviewer]=await Promise.all([
      this.prisma.employee.findUnique({where:{id:dto.employeeId},select:{id:true,employmentStatus:true}}),
      this.prisma.employee.findUnique({where:{id:dto.reviewerId},select:{id:true,employmentStatus:true}})
    ]);
    if(!employee||employee.employmentStatus==='EXITED'||!reviewer||reviewer.employmentStatus==='EXITED') throw new BadRequestException('Employee or reviewer is unavailable');
    return this.prisma.$transaction(async tx=>{
      const review=await tx.performanceReview.create({data:{employeeId:dto.employeeId,reviewerId:dto.reviewerId,createdById:user.userId,cycleName:dto.cycleName.trim(),periodStart:new Date(dto.periodStart),periodEnd:new Date(dto.periodEnd)}});
      await tx.auditLog.create({data:{actorUserId:user.userId,action:'PERFORMANCE_REVIEW_CREATED',entityType:'PerformanceReview',entityId:review.id}});
      return review;
    });
  }
  async update(id:string,dto:UpdateReviewDto,user:AuthenticatedUser) {
    return this.prisma.$transaction(async tx=>{
      const review=await tx.performanceReview.findUnique({where:{id},include:{employee:{select:{userId:true}}}});
      if(!review) throw new NotFoundException('Review not found');
      const manager=user.roles.some(r=>MANAGERS.includes(r));
      if(!manager&&review.employee.userId!==user.userId) throw new ForbiddenException('You can only view or acknowledge your own review');
      if(!manager&&dto.status!=='ACKNOWLEDGED') throw new ForbiddenException('Employees can only acknowledge their review');
      if(!manager&&review.status!=='SUBMITTED') throw new BadRequestException('Only submitted reviews can be acknowledged');
      const updated=await tx.performanceReview.update({where:{id},data:{status:dto.status,rating:manager&&dto.rating!==undefined?dto.rating:undefined,strengths:manager?dto.strengths:undefined,improvements:manager?dto.improvements:undefined,feedback:manager?dto.feedback:undefined}});
      await tx.auditLog.create({data:{actorUserId:user.userId,action:'PERFORMANCE_REVIEW_UPDATED',entityType:'PerformanceReview',entityId:id,metadata:{status:dto.status}}});
      return updated;
    });
  }
  async addGoal(id:string,dto:CreateGoalDto,user:AuthenticatedUser) {
    const review=await this.prisma.performanceReview.findUnique({where:{id},select:{id:true,status:true}});
    if(!review) throw new NotFoundException('Review not found');
    if(review.status!=='DRAFT') throw new BadRequestException('Goals can only be added while review is in draft');
    return this.prisma.$transaction(async tx=>{
      const goal=await tx.performanceGoal.create({data:{reviewId:id,title:dto.title.trim(),description:dto.description?.trim(),target:dto.target?.trim()}});
      await tx.auditLog.create({data:{actorUserId:user.userId,action:'PERFORMANCE_GOAL_CREATED',entityType:'PerformanceGoal',entityId:goal.id}});
      return goal;
    });
  }
}
