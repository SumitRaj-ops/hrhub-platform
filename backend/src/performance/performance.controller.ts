import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthenticatedUser, CurrentUser } from '../auth/decorators/current-user.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { CreateGoalDto } from './dto/create-goal.dto';
import { CreateReviewParticipantDto } from './dto/create-review-participant.dto';
import { SubmitReviewFeedbackDto } from './dto/submit-review-feedback.dto';
import { CreateObjectiveDto } from './dto/create-objective.dto';
import { CreateKeyResultDto } from './dto/create-key-result.dto';
import { UpdateKeyResultDto } from './dto/update-key-result.dto';
import { PerformanceService } from './performance.service';

@Controller('performance')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Roles('Super Admin','HR Admin','HR Executive','Department Manager','Employee')
export class PerformanceController {
  constructor(private readonly service: PerformanceService) {}
  @Get('objectives')
  @Permissions('performance.read')
  objectives(@CurrentUser() user:AuthenticatedUser) { return this.service.objectives(user); }
  @Post('objectives')
  @Roles('Super Admin','HR Admin','HR Executive','Department Manager')
  @Permissions('performance.review.create')
  createObjective(@Body() dto:CreateObjectiveDto,@CurrentUser() user:AuthenticatedUser) { return this.service.createObjective(dto,user); }
  @Post('objectives/:id/key-results')
  @Roles('Super Admin','HR Admin','HR Executive','Department Manager','Employee')
  @Permissions('performance.review.update')
  addKeyResult(@Param('id',ParseUUIDPipe) id:string,@Body() dto:CreateKeyResultDto,@CurrentUser() user:AuthenticatedUser) { return this.service.addKeyResult(id,dto,user); }
  @Patch('key-results/:id/progress')
  @Roles('Super Admin','HR Admin','HR Executive','Department Manager','Employee')
  @Permissions('performance.review.update')
  updateKeyResult(@Param('id',ParseUUIDPipe) id:string,@Body() dto:UpdateKeyResultDto,@CurrentUser() user:AuthenticatedUser) { return this.service.updateKeyResult(id,dto,user); }
  @Get()
  @Permissions('performance.read')
  list(@CurrentUser() user: AuthenticatedUser) { return this.service.list(user); }
  @Post('reviews')
  @Roles('Super Admin','HR Admin','HR Executive','Department Manager')
  @Permissions('performance.review.create')
  create(@Body() dto: CreateReviewDto, @CurrentUser() user: AuthenticatedUser) { return this.service.create(dto,user); }
  @Patch('reviews/:id')
  @Permissions('performance.review.update')
  update(@Param('id',ParseUUIDPipe) id:string,@Body() dto:UpdateReviewDto,@CurrentUser() user:AuthenticatedUser) { return this.service.update(id,dto,user); }
  @Post('reviews/:id/participants')
  @Roles('Super Admin','HR Admin','HR Executive','Department Manager')
  @Permissions('performance.review.create')
  addParticipant(@Param('id',ParseUUIDPipe) id:string,@Body() dto:CreateReviewParticipantDto,@CurrentUser() user:AuthenticatedUser) { return this.service.addParticipant(id,dto,user); }
  @Post('reviews/:id/feedback')
  @Permissions('performance.review.update')
  submitFeedback(@Param('id',ParseUUIDPipe) id:string,@Body() dto:SubmitReviewFeedbackDto,@CurrentUser() user:AuthenticatedUser) { return this.service.submitFeedback(id,dto,user); }
  @Post('reviews/:id/goals')
  @Roles('Super Admin','HR Admin','HR Executive','Department Manager')
  @Permissions('performance.goal.create')
  addGoal(@Param('id',ParseUUIDPipe) id:string,@Body() dto:CreateGoalDto,@CurrentUser() user:AuthenticatedUser) { return this.service.addGoal(id,dto,user); }
}
