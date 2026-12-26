import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { CreateGoalDto } from './dto/create-goal.dto';
import { CreateReviewParticipantDto } from './dto/create-review-participant.dto';
import { SubmitReviewFeedbackDto } from './dto/submit-review-feedback.dto';
import { CreateObjectiveDto } from './dto/create-objective.dto';
import { CreateKeyResultDto } from './dto/create-key-result.dto';
import { UpdateKeyResultDto } from './dto/update-key-result.dto';

const MANAGERS=['Super Admin','HR Admin','HR Executive','Department Manager'];
@Injectable()
export class PerformanceService {
  constructor(private readonly prisma:PrismaService) {}
  private async employeeFor(user:AuthenticatedUser) {
    const employee=await this.prisma.employee.findUnique({where:{userId:user.userId},select:{id:true}});
    if(!employee) throw new ForbiddenException('Employee profile is not linked');
    return employee;
  }
  async list(user:AuthenticatedUser) {
    const manager=user.roles.some(r=>MANAGERS.includes(r));
    const employee=await this.prisma.employee.findUnique({where:{userId:user.userId},select:{id:true}});
    if(!manager&&!employee) throw new ForbiddenException('Employee profile is not linked');
    const rows=await this.prisma.performanceReview.findMany({
      where:manager?undefined:{OR:[{employeeId:employee!.id},{participants:{some:{reviewerEmployeeId:employee!.id}}}]},
      include:{employee:{select:{id:true,employeeCode:true,firstName:true,lastName:true,department:{select:{name:true}}}},reviewer:{select:{id:true,firstName:true,lastName:true}},goals:true,participants:{include:{reviewerEmployee:{select:{id:true,employeeCode:true,firstName:true,lastName:true}}},orderBy:{createdAt:'asc'}}},
      orderBy:{periodEnd:'desc'}
    });
    return rows.map(review=>({...review,participants:review.participants.map(participant=>({...participant,reviewerEmployee:participant.isAnonymous?null:participant.reviewerEmployee,reviewerEmployeeId:participant.isAnonymous?null:participant.reviewerEmployeeId,reviewerLabel:participant.isAnonymous?'Anonymous':[participant.reviewerEmployee.firstName,participant.reviewerEmployee.lastName].filter(Boolean).join(' '),isMine:employee?.id===participant.reviewerEmployeeId}))}));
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
  async addParticipant(reviewId:string,dto:CreateReviewParticipantDto,user:AuthenticatedUser) {
    const review=await this.prisma.performanceReview.findUnique({where:{id:reviewId},select:{id:true,status:true,employeeId:true}});
    if(!review) throw new NotFoundException('Review not found');
    if(review.status==='CLOSED') throw new BadRequestException('Closed reviews cannot accept participants');
    const reviewer=await this.prisma.employee.findUnique({where:{id:dto.reviewerEmployeeId},select:{id:true,employmentStatus:true}});
    if(!reviewer||reviewer.employmentStatus==='EXITED') throw new BadRequestException('Reviewer is unavailable');
    const existing=await this.prisma.performanceReviewParticipant.findUnique({where:{reviewId_reviewerEmployeeId:{reviewId,reviewerEmployeeId:dto.reviewerEmployeeId}},select:{id:true}});
    if(existing) throw new ConflictException('This employee is already assigned to the review');
    const participant=await this.prisma.performanceReviewParticipant.create({data:{reviewId,reviewerEmployeeId:dto.reviewerEmployeeId,reviewerType:dto.reviewerType,isAnonymous:dto.isAnonymous??false}});
    await this.prisma.auditLog.create({data:{actorUserId:user.userId,action:'PERFORMANCE_360_PARTICIPANT_ADDED',entityType:'PerformanceReviewParticipant',entityId:participant.id}});
    return participant;
  }
  async submitFeedback(reviewId:string,dto:SubmitReviewFeedbackDto,user:AuthenticatedUser) {
    const employee=await this.employeeFor(user);
    const review=await this.prisma.performanceReview.findUnique({where:{id:reviewId},select:{id:true,status:true}});
    if(!review) throw new NotFoundException('Review not found');
    if(review.status==='CLOSED') throw new BadRequestException('This review is closed');
    const participant=await this.prisma.performanceReviewParticipant.findFirst({where:{reviewId,reviewerEmployeeId:employee.id}});
    if(!participant) throw new ForbiddenException('You are not assigned to this 360 review');
    if(participant.submittedAt) throw new BadRequestException('Your feedback has already been submitted');
    const updated=await this.prisma.performanceReviewParticipant.updateMany({where:{id:participant.id,submittedAt:null},data:{rating:dto.rating,strengths:dto.strengths,improvements:dto.improvements,feedback:dto.feedback,submittedAt:new Date()}});
    if(updated.count!==1) throw new BadRequestException('Feedback was already submitted');
    await this.prisma.auditLog.create({data:{actorUserId:user.userId,action:'PERFORMANCE_360_FEEDBACK_SUBMITTED',entityType:'PerformanceReviewParticipant',entityId:participant.id}});
    return this.prisma.performanceReviewParticipant.findUnique({where:{id:participant.id},select:{id:true,reviewId:true,reviewerType:true,rating:true,submittedAt:true}});
  }
  async objectives(user:AuthenticatedUser) {
    const manager=user.roles.some(r=>MANAGERS.includes(r));
    const employee=await this.prisma.employee.findUnique({where:{userId:user.userId},select:{id:true}});
    if(!manager&&!employee) throw new ForbiddenException('Employee profile is not linked');
    const rows=await this.prisma.performanceObjective.findMany({
      where:manager?undefined:{ownerEmployeeId:employee!.id},
      include:{owner:{select:{id:true,employeeCode:true,firstName:true,lastName:true,department:{select:{name:true}}}},keyResults:{orderBy:{createdAt:'asc'}}},
      orderBy:{periodEnd:'desc'}
    });
    return rows.map(objective=>({...objective,isOwner:employee?.id===objective.ownerEmployeeId}));
  }
  async createObjective(dto:CreateObjectiveDto,user:AuthenticatedUser) {
    if(new Date(dto.periodEnd)<new Date(dto.periodStart)) throw new BadRequestException('Objective period end must be after start');
    const employee=await this.prisma.employee.findUnique({where:{id:dto.employeeId},select:{id:true,employmentStatus:true}});
    if(!employee||employee.employmentStatus==='EXITED') throw new BadRequestException('Objective owner is unavailable');
    const objective=await this.prisma.performanceObjective.create({data:{ownerEmployeeId:dto.employeeId,createdById:user.userId,title:dto.title.trim(),description:dto.description?.trim(),cycleName:dto.cycleName.trim(),periodStart:new Date(dto.periodStart),periodEnd:new Date(dto.periodEnd)}});
    await this.prisma.auditLog.create({data:{actorUserId:user.userId,action:'PERFORMANCE_OBJECTIVE_CREATED',entityType:'PerformanceObjective',entityId:objective.id}});
    return objective;
  }
  async addKeyResult(objectiveId:string,dto:CreateKeyResultDto,user:AuthenticatedUser) {
    const manager=user.roles.some(r=>MANAGERS.includes(r));
    const employee=await this.prisma.employee.findUnique({where:{userId:user.userId},select:{id:true}});
    const objective=await this.prisma.performanceObjective.findUnique({where:{id:objectiveId},select:{id:true,ownerEmployeeId:true,status:true}});
    if(!objective) throw new NotFoundException('Objective not found');
    if(!manager&&objective.ownerEmployeeId!==employee?.id) throw new ForbiddenException('You can only manage your own objectives');
    if(objective.status!=='ACTIVE') throw new BadRequestException('Key results can only be added to active objectives');
    if(dto.currentValue!==undefined&&dto.currentValue>dto.targetValue) throw new BadRequestException('Current value cannot exceed target value');
    const result=await this.prisma.performanceKeyResult.create({data:{objectiveId,title:dto.title.trim(),description:dto.description?.trim(),targetValue:dto.targetValue,currentValue:dto.currentValue??0,unit:dto.unit?.trim()||'number',dueDate:dto.dueDate?new Date(dto.dueDate):undefined}});
    await this.prisma.auditLog.create({data:{actorUserId:user.userId,action:'PERFORMANCE_KEY_RESULT_CREATED',entityType:'PerformanceKeyResult',entityId:result.id}});
    return result;
  }
  async updateKeyResult(id:string,dto:UpdateKeyResultDto,user:AuthenticatedUser) {
    const manager=user.roles.some(r=>MANAGERS.includes(r));
    const employee=await this.prisma.employee.findUnique({where:{userId:user.userId},select:{id:true}});
    const result=await this.prisma.performanceKeyResult.findUnique({where:{id},include:{objective:{select:{ownerEmployeeId:true,status:true}}}});
    if(!result) throw new NotFoundException('Key result not found');
    if(!manager&&result.objective.ownerEmployeeId!==employee?.id) throw new ForbiddenException('You can only update your own key results');
    if(result.objective.status!=='ACTIVE') throw new BadRequestException('Only active objectives can be updated');
    if(dto.currentValue>Number(result.targetValue)) throw new BadRequestException('Current value cannot exceed target value');
    const status=dto.status??(dto.currentValue>=Number(result.targetValue)?'ACHIEVED':'IN_PROGRESS');
    const updated=await this.prisma.performanceKeyResult.updateMany({where:{id},data:{currentValue:dto.currentValue,status}});
    if(updated.count!==1) throw new NotFoundException('Key result not found');
    await this.prisma.auditLog.create({data:{actorUserId:user.userId,action:'PERFORMANCE_KEY_RESULT_UPDATED',entityType:'PerformanceKeyResult',entityId:id,metadata:{currentValue:dto.currentValue,status}}});
    return this.prisma.performanceKeyResult.findUnique({where:{id}});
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
