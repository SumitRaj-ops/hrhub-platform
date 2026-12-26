import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthenticatedUser, CurrentUser } from '../auth/decorators/current-user.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateCourseDto } from './dto/create-course.dto';
import { SubmitAssessmentDto } from './dto/submit-assessment.dto';
import { TrainingService } from './training.service';
@Controller('training')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Roles('Super Admin','HR Admin','HR Executive','Department Manager','Field Supervisor','Employee')
export class TrainingController {
  constructor(private readonly training: TrainingService) {}
  @Get() @Permissions('training.read')
  list(@CurrentUser() user: AuthenticatedUser) { return this.training.list(user); }
  @Get('reports') @Roles('Super Admin','HR Admin','HR Executive') @Permissions('training.read')
  reports(@CurrentUser() user:AuthenticatedUser) { return this.training.reports(user); }
  @Post('courses') @Roles('Super Admin','HR Admin','HR Executive') @Permissions('training.create')
  create(@Body() dto: CreateCourseDto, @CurrentUser() user: AuthenticatedUser) { return this.training.create(dto,user); }
  @Patch('courses/:id/publish') @Roles('Super Admin','HR Admin','HR Executive') @Permissions('training.create')
  publish(@Param('id',ParseUUIDPipe) id:string,@Body('isPublished') isPublished:boolean,@CurrentUser() user:AuthenticatedUser) { return this.training.publish(id,isPublished,user); }
  @Post('courses/:id/enroll') @Permissions('training.enroll')
  enroll(@Param('id',ParseUUIDPipe) id:string,@CurrentUser() user:AuthenticatedUser) { return this.training.enroll(id,user); }
  @Patch('enrollments/:id/lessons/:lessonId/complete') @Permissions('training.complete')
  completeLesson(@Param('id',ParseUUIDPipe) id:string,@Param('lessonId',ParseUUIDPipe) lessonId:string,@CurrentUser() user:AuthenticatedUser) { return this.training.completeLesson(id,lessonId,user); }
  @Post('enrollments/:id/assessments/:assessmentId/submit') @Permissions('training.complete')
  submit(@Param('id',ParseUUIDPipe) id:string,@Param('assessmentId',ParseUUIDPipe) assessmentId:string,@Body() dto:SubmitAssessmentDto,@CurrentUser() user:AuthenticatedUser) { return this.training.submitAssessment(id,assessmentId,dto,user); }
}