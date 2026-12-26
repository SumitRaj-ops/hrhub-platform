import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AuthenticatedUser, CurrentUser } from '../auth/decorators/current-user.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateJobOpeningDto } from './dto/create-job-opening.dto';
import { CreateCandidateDto } from './dto/create-candidate.dto';
import { UpdateCandidateStageDto } from './dto/update-candidate-stage.dto';
import { RecruitmentService } from './recruitment.service';

const HR_ROLES = ['Super Admin', 'HR Admin', 'HR Executive'];

@Controller('recruitment')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Roles(...HR_ROLES)
export class RecruitmentController {
  constructor(private readonly recruitment: RecruitmentService) {}

  @Get('jobs')
  @Permissions('recruitment.job.read')
  jobs(@Query('status') status?: string) { return this.recruitment.listJobs(status); }

  @Post('jobs')
  @Permissions('recruitment.job.create')
  createJob(@Body() dto: CreateJobOpeningDto, @CurrentUser() user: AuthenticatedUser) {
    return this.recruitment.createJob(dto, user);
  }

  @Patch('jobs/:id/status')
  @Permissions('recruitment.job.update')
  updateJobStatus(@Param('id', ParseUUIDPipe) id: string, @Body('status') status: string, @CurrentUser() user: AuthenticatedUser) {
    return this.recruitment.updateJobStatus(id, status, user);
  }

  @Get('jobs/:id/candidates')
  @Permissions('recruitment.candidate.read')
  candidates(@Param('id', ParseUUIDPipe) id: string, @Query('stage') stage?: string) {
    return this.recruitment.listCandidates(id, stage);
  }

  @Post('jobs/:id/candidates')
  @Permissions('recruitment.candidate.create')
  addCandidate(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateCandidateDto, @CurrentUser() user: AuthenticatedUser) {
    return this.recruitment.addCandidate(id, dto, user);
  }

  @Patch('candidates/:id/stage')
  @Permissions('recruitment.candidate.update')
  updateCandidateStage(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCandidateStageDto, @CurrentUser() user: AuthenticatedUser) {
    return this.recruitment.updateCandidateStage(id, dto, user);
  }
}
