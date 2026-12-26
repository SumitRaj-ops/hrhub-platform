import { BadRequestException, Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { CreateJobOpeningDto } from './dto/create-job-opening.dto';
import { CreateCandidateDto } from './dto/create-candidate.dto';
import { UpdateCandidateStageDto } from './dto/update-candidate-stage.dto';

const JOB_STATUSES = ['DRAFT','OPEN','ON_HOLD','CLOSED','CANCELLED'];
const CANDIDATE_STAGES = ['APPLIED','SHORTLISTED','INTERVIEW','SELECTED','REJECTED','WITHDRAWN'];

@Injectable()
export class RecruitmentService {
  constructor(private readonly prisma: PrismaService) {}

  listJobs(status?: string) {
    if (status && !JOB_STATUSES.includes(status)) throw new BadRequestException('Invalid job status');
    return this.prisma.jobOpening.findMany({
      where: status ? { status } : undefined,
      include: { department: { select: { id: true, name: true } }, _count: { select: { candidates: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createJob(dto: CreateJobOpeningDto, actor: AuthenticatedUser) {
    if (dto.salaryMin !== undefined && dto.salaryMax !== undefined && dto.salaryMax < dto.salaryMin) {
      throw new BadRequestException('Maximum salary must be greater than or equal to minimum salary');
    }
    try {
      return await this.prisma.$transaction(async tx => {
        const job = await tx.jobOpening.create({ data: {
          title: dto.title, jobCode: dto.jobCode, description: dto.description,
          employmentType: dto.employmentType ?? 'FULL_TIME', location: dto.location,
          salaryMin: dto.salaryMin, salaryMax: dto.salaryMax,
          departmentId: dto.departmentId, openingDate: dto.openingDate ? new Date(dto.openingDate) : undefined,
          closingDate: dto.closingDate ? new Date(dto.closingDate) : undefined,
          createdById: actor.userId,
        }});
        await tx.auditLog.create({ data: { actorUserId: actor.userId, action: 'JOB_OPENING_CREATED', entityType: 'JobOpening', entityId: job.id, metadata: { jobCode: job.jobCode } } });
        return job;
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new ConflictException('Job code already exists');
      throw e;
    }
  }

  async updateJobStatus(id: string, status: string, actor: AuthenticatedUser) {
    if (!JOB_STATUSES.includes(status)) throw new BadRequestException('Invalid job status');
    return this.prisma.$transaction(async tx => {
      const exists = await tx.jobOpening.findUnique({ where: { id }, select: { id: true } });
      if (!exists) throw new NotFoundException('Job opening not found');
      const job = await tx.jobOpening.update({ where: { id }, data: { status } });
      await tx.auditLog.create({ data: { actorUserId: actor.userId, action: 'JOB_OPENING_STATUS_UPDATED', entityType: 'JobOpening', entityId: id, metadata: { status } } });
      return job;
    });
  }

  async listCandidates(jobId: string, stage?: string) {
    const job = await this.prisma.jobOpening.findUnique({ where: { id: jobId }, select: { id: true } });
    if (!job) throw new NotFoundException('Job opening not found');
    if (stage && !CANDIDATE_STAGES.includes(stage)) throw new BadRequestException('Invalid candidate stage');
    return this.prisma.candidate.findMany({
      where: { jobOpeningId: jobId, ...(stage ? { stage } : {}) },
      include: { activities: { orderBy: { createdAt: 'desc' }, take: 10 } },
      orderBy: { appliedAt: 'desc' },
    });
  }

  async addCandidate(jobId: string, dto: CreateCandidateDto, actor: AuthenticatedUser) {
    return this.prisma.$transaction(async tx => {
      const job = await tx.jobOpening.findUnique({ where: { id: jobId }, select: { id: true, status: true } });
      if (!job) throw new NotFoundException('Job opening not found');
      if (job.status !== 'OPEN') throw new BadRequestException('Candidates can only be added to open jobs');
      const candidate = await tx.candidate.create({ data: {
        jobOpeningId: jobId, firstName: dto.firstName, lastName: dto.lastName,
        email: dto.email, phone: dto.phone, source: dto.source, notes: dto.notes,
      }});
      await tx.candidateActivity.create({ data: { candidateId: candidate.id, actorUserId: actor.userId, action: 'CANDIDATE_ADDED', note: 'Candidate application recorded' } });
      await tx.auditLog.create({ data: { actorUserId: actor.userId, action: 'CANDIDATE_ADDED', entityType: 'Candidate', entityId: candidate.id } });
      return candidate;
    });
  }

  async updateCandidateStage(id: string, dto: UpdateCandidateStageDto, actor: AuthenticatedUser) {
    if (!CANDIDATE_STAGES.includes(dto.stage)) throw new BadRequestException('Invalid candidate stage');
    return this.prisma.$transaction(async tx => {
      const exists = await tx.candidate.findUnique({ where: { id }, select: { id: true, stage: true, firstName: true, lastName: true, jobOpening: { select: { title: true, createdById: true } } } });
      if (!exists) throw new NotFoundException('Candidate not found');
      const candidate = await tx.candidate.update({ where: { id }, data: { stage: dto.stage } });
      await tx.candidateActivity.create({ data: { candidateId: id, actorUserId: actor.userId, action: 'STAGE_CHANGED', note: dto.note ?? (exists.stage + ' -> ' + dto.stage) } });
      await tx.auditLog.create({ data: { actorUserId: actor.userId, action: 'CANDIDATE_STAGE_UPDATED', entityType: 'Candidate', entityId: id, metadata: { from: exists.stage, to: dto.stage } } });
      if (exists.jobOpening.createdById !== actor.userId) {
        await tx.notification.create({ data: { userId: exists.jobOpening.createdById, title: 'Candidate stage updated', message: `${exists.firstName} ${exists.lastName ?? ''} moved to ${dto.stage} for ${exists.jobOpening.title}.`.trim(), type: 'RECRUITMENT', link: '/recruitment' } });
      }
      return candidate;
    });
  }
}
