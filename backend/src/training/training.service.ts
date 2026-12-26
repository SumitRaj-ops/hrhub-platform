import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { SubmitAssessmentDto } from './dto/submit-assessment.dto';
const HR=['Super Admin','HR Admin','HR Executive'];
@Injectable()
export class TrainingService {
  constructor(private readonly prisma:PrismaService) {}
  private async employeeFor(user:AuthenticatedUser) {
    const employee=await this.prisma.employee.findUnique({where:{userId:user.userId},select:{id:true}});
    if(!employee) throw new ForbiddenException('Employee profile is not linked to this account');
    return employee;
  }
  async list(user:AuthenticatedUser) {
    const hr=user.roles.some(r=>HR.includes(r));
    const employee=hr?null:await this.employeeFor(user);
    const courses=await this.prisma.trainingCourse.findMany({
      where:hr?{}:{isPublished:true},
      include:{lessons:{orderBy:{sortOrder:'asc'}},assessments:{select:{id:true,title:true,passMark:true,questions:true}},enrollments:employee?{where:{employeeId:employee.id},include:{employee:{select:{firstName:true,lastName:true,employeeCode:true}},lessonCompletions:true,assessmentAttempts:true}}:{select:{id:true,completedAt:true,certificateCode:true}}},
      orderBy:{createdAt:'desc'}
    });
    return courses.map(c=>({...c,assessments:c.assessments.map(a=>({...a,questions:hr?a.questions:(Array.isArray(a.questions)?a.questions.map((q:any)=>({question:q.question,options:q.options})):[])}))}));
  }
  async reports(user:AuthenticatedUser) {
    if(!user.roles.some(r=>HR.includes(r))) throw new ForbiddenException('HR access required');
    const courses=await this.prisma.trainingCourse.findMany({
      include:{
        lessons:true,
        enrollments:{
          include:{
            employee:{select:{id:true,employeeCode:true,firstName:true,lastName:true,department:{select:{name:true}}}},
            lessonCompletions:true,
            assessmentAttempts:true
          },
          orderBy:{enrolledAt:'desc'}
        }
      },
      orderBy:{createdAt:'desc'}
    });
    return courses.map(course=>{
      const totalLessons=course.lessons.length;
      const enrollments=course.enrollments.map(enrollment=>{
        const completedLessons=enrollment.lessonCompletions.length;
        const scores=enrollment.assessmentAttempts.map(attempt=>attempt.score);
        return {
          enrollmentId:enrollment.id,
          employee:enrollment.employee,
          enrolledAt:enrollment.enrolledAt,
          completedAt:enrollment.completedAt,
          certificateCode:enrollment.certificateCode,
          progressPercent:totalLessons?Math.min(100,Math.round(completedLessons/totalLessons*100)):0,
          completedLessons,
          totalLessons,
          assessmentAttempts:enrollment.assessmentAttempts.length,
          latestAssessmentScore:scores.length?scores[0]:null,
          passedAssessments:enrollment.assessmentAttempts.filter(attempt=>attempt.passed).length
        };
      });
      const completed=enrollments.filter(enrollment=>!!enrollment.completedAt).length;
      const scores=course.enrollments.flatMap(enrollment=>enrollment.assessmentAttempts.map(attempt=>attempt.score));
      return {
        courseId:course.id,title:course.title,category:course.category,level:course.level,
        isPublished:course.isPublished,totalLessons,enrolledCount:enrollments.length,
        completedCount:completed,inProgressCount:enrollments.length-completed,
        completionRate:enrollments.length?Math.round(completed/enrollments.length*100):0,
        averageAssessmentScore:scores.length?Math.round(scores.reduce((sum,score)=>sum+score,0)/scores.length):null,
        certificatesIssued:enrollments.filter(enrollment=>!!enrollment.certificateCode).length,
        enrollments
      };
    });
  }
  async create(dto:CreateCourseDto,user:AuthenticatedUser) {
    if(!dto.lessons?.length) throw new BadRequestException('Add at least one lesson');
    if(dto.questions?.some(q=>q.options.length<2||q.correctIndex>=q.options.length)) throw new BadRequestException('Each assessment question needs at least two options and a valid answer');
    return this.prisma.$transaction(async tx=>{
      const lessons = dto.lessons.map((lesson, index) => ({
        title: lesson.title.trim(),
        content: lesson.content,
        resourceUrl: lesson.resourceUrl,
        sortOrder: index,
      }));
      const course = await tx.trainingCourse.create({
        data: {
          title: dto.title.trim(),
          description: dto.description,
          category: dto.category,
          level: dto.level ?? 'ALL',
          isPublished: dto.isPublished ?? false,
          createdById: user.userId,
          lessons: { create: lessons },
        },
      });
      if(dto.questions?.length) await tx.trainingAssessment.create({data:{courseId:course.id,title:'Course assessment',questions:dto.questions as unknown as Prisma.InputJsonValue,passMark:60}});
      await tx.auditLog.create({data:{actorUserId:user.userId,action:'TRAINING_COURSE_CREATED',entityType:'TrainingCourse',entityId:course.id}});
      return course;
    });
  }
  async publish(id:string,isPublished:boolean,user:AuthenticatedUser) {
    if(typeof isPublished!=='boolean') throw new BadRequestException('isPublished must be a boolean');
    const course=await this.prisma.trainingCourse.update({where:{id},data:{isPublished}});
    await this.prisma.auditLog.create({data:{actorUserId:user.userId,action:isPublished?'TRAINING_COURSE_PUBLISHED':'TRAINING_COURSE_UNPUBLISHED',entityType:'TrainingCourse',entityId:id}});
    return course;
  }
  async enroll(courseId:string,user:AuthenticatedUser) {
    const employee=await this.employeeFor(user);
    const course=await this.prisma.trainingCourse.findFirst({where:{id:courseId,isPublished:true},select:{id:true}});
    if(!course) throw new NotFoundException('Published course not found');
    return this.prisma.trainingEnrollment.upsert({where:{courseId_employeeId:{courseId,employeeId:employee.id}},create:{courseId,employeeId:employee.id},update:{},include:{course:true}});
  }
  private async ownedEnrollment(id:string,user:AuthenticatedUser) {
    const employee=await this.employeeFor(user);
    const enrollment=await this.prisma.trainingEnrollment.findFirst({where:{id,employeeId:employee.id},include:{course:{include:{lessons:true,assessments:true}}}});
    if(!enrollment) throw new NotFoundException('Training enrollment not found');
    return enrollment;
  }
  private async updateCertificate(enrollmentId:string) {
    const enrollment=await this.prisma.trainingEnrollment.findUnique({where:{id:enrollmentId},include:{course:{include:{lessons:true,assessments:true}},lessonCompletions:true,assessmentAttempts:true}});
    if(!enrollment) return;
    const lessonsDone=enrollment.course.lessons.every(l=>enrollment.lessonCompletions.some(c=>c.lessonId===l.id));
    const assessmentsPassed=enrollment.course.assessments.every(a=>enrollment.assessmentAttempts.some(x=>x.assessmentId===a.id&&x.passed));
    if(lessonsDone&&assessmentsPassed&&!enrollment.completedAt) await this.prisma.trainingEnrollment.update({where:{id:enrollmentId},data:{completedAt:new Date(),certificateCode:'HRH-'+enrollmentId.replace(/-/g,'').slice(0,12).toUpperCase()}});
  }
  async completeLesson(id:string,lessonId:string,user:AuthenticatedUser) {
    const enrollment=await this.ownedEnrollment(id,user);
    if(!enrollment.course.lessons.some(l=>l.id===lessonId)) throw new NotFoundException('Lesson not found in this course');
    const result=await this.prisma.trainingLessonCompletion.upsert({where:{enrollmentId_lessonId:{enrollmentId:id,lessonId}},create:{enrollmentId:id,lessonId},update:{}});
    await this.updateCertificate(id);
    await this.prisma.auditLog.create({data:{actorUserId:user.userId,action:'TRAINING_LESSON_COMPLETED',entityType:'TrainingEnrollment',entityId:id,metadata:{lessonId}}});
    return result;
  }
  async submitAssessment(id:string,assessmentId:string,dto:SubmitAssessmentDto,user:AuthenticatedUser) {
    const enrollment=await this.ownedEnrollment(id,user);
    const assessment=enrollment.course.assessments.find(a=>a.id===assessmentId);
    if(!assessment) throw new NotFoundException('Assessment not found');
    const questions=assessment.questions as unknown as {question:string;options:string[];correctIndex:number}[];
    if(!Array.isArray(questions)||questions.length===0||questions.some(q=>!Array.isArray(q.options)||q.options.length<2||!Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>=q.options.length)) throw new BadRequestException('Assessment questions are not configured correctly');
    if(dto.answers.length!==questions.length) throw new BadRequestException('Answer every question');
    if(dto.answers.some((answer,i)=>!Number.isInteger(answer)||answer<0||answer>=questions[i].options.length)) throw new BadRequestException('One or more selected answers are invalid');
    const correct=questions.reduce((n,q,i)=>n+(q.correctIndex===dto.answers[i]?1:0),0);
    const score=questions.length?Math.round(correct/questions.length*100):0;
    const passed=score>=assessment.passMark;
    const attempt=await this.prisma.trainingAssessmentAttempt.create({data:{assessmentId,enrollmentId:id,score,passed}});
    await this.updateCertificate(id);
    await this.prisma.auditLog.create({data:{actorUserId:user.userId,action:'TRAINING_ASSESSMENT_SUBMITTED',entityType:'TrainingEnrollment',entityId:id,metadata:{assessmentId,score,passed}}});
    return attempt;
  }
}