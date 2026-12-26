import { BadRequestException, Injectable, NotFoundException, ConflictException, ServiceUnavailableException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { CreateJobOpeningDto } from './dto/create-job-opening.dto';
import { CreateCandidateDto } from './dto/create-candidate.dto';
import { UpdateCandidateStageDto } from './dto/update-candidate-stage.dto';

const JOB_STATUSES = ['DRAFT','OPEN','ON_HOLD','CLOSED','CANCELLED'];
const CANDIDATE_STAGES = ['APPLIED','SHORTLISTED','INTERVIEW','SELECTED','REJECTED','WITHDRAWN'];

@Injectable()
export class RecruitmentService {
  private readonly s3?: S3Client;
  private readonly bucket = process.env.NEON_STORAGE_BUCKET || 'hrhub-employee-documents';

  constructor(private readonly prisma: PrismaService) {
    const endpoint = process.env.NEON_STORAGE_ENDPOINT;
    const accessKeyId = process.env.NEON_STORAGE_ACCESS_KEY_ID;
    const secretAccessKey = process.env.NEON_STORAGE_SECRET_ACCESS_KEY;
    if (endpoint && accessKeyId && secretAccessKey) {
      this.s3 = new S3Client({ endpoint, region: process.env.NEON_STORAGE_REGION || 'us-east-2', forcePathStyle: true, credentials: { accessKeyId, secretAccessKey } });
    }
  }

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
    const rows = await this.prisma.candidate.findMany({
      where: { jobOpeningId: jobId, ...(stage ? { stage } : {}) },
      include: { activities: { orderBy: { createdAt: 'desc' }, take: 10 } },
      orderBy: { appliedAt: 'desc' },
    });
    return rows.map(({ resumeObjectKey, ...candidate }) => ({ ...candidate, resumeAvailable: Boolean(resumeObjectKey) }));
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


  async uploadResume(id: string, file: { buffer: Buffer; size: number; mimetype: string }, actor: AuthenticatedUser) {
    if (!this.s3) throw new ServiceUnavailableException('Private document storage is not configured on the API');
    if (!file?.buffer || file.size <= 0 || file.buffer.length !== file.size) throw new BadRequestException('The uploaded file is empty or invalid');
    if (file.size > 5 * 1024 * 1024) throw new BadRequestException('Resume size must not exceed 5 MB');
    const isPdf = file.mimetype === 'application/pdf' && file.buffer.subarray(0, 5).toString('ascii') === '%PDF-';
    if (!isPdf) throw new BadRequestException('Only valid PDF resumes are allowed');
    const candidate = await this.prisma.candidate.findUnique({ where: { id }, select: { id: true, resumeObjectKey: true } });
    if (!candidate) throw new NotFoundException('Candidate not found');
    const objectKey = 'recruitment/candidates/' + id + '/' + randomUUID() + '.pdf';
    await this.s3.send(new PutObjectCommand({ Bucket: this.bucket, Key: objectKey, Body: file.buffer, ContentType: 'application/pdf', ContentLength: file.size, ServerSideEncryption: 'AES256' }));
    try {
      const updated = await this.prisma.$transaction(async tx => {
        const row = await tx.candidate.update({ where: { id }, data: { resumeObjectKey: objectKey } });
        await tx.candidateActivity.create({ data: { candidateId: id, actorUserId: actor.userId, action: 'RESUME_UPLOADED', note: 'PDF resume uploaded' } });
        await tx.auditLog.create({ data: { actorUserId: actor.userId, action: 'CANDIDATE_RESUME_UPLOADED', entityType: 'Candidate', entityId: id, metadata: { sizeBytes: file.size, mimeType: 'application/pdf' } } });
        return { id: row.id, resumeAvailable: true };
      });
      if (candidate.resumeObjectKey) await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: candidate.resumeObjectKey })).catch(() => undefined);
      return updated;
    } catch (error) {
      await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: objectKey })).catch(() => undefined);
      throw error;
    }
  }

  async downloadResume(id: string) {
    if (!this.s3) throw new ServiceUnavailableException('Private document storage is not configured on the API');
    const candidate = await this.prisma.candidate.findUnique({ where: { id }, select: { id: true, resumeObjectKey: true } });
    if (!candidate) throw new NotFoundException('Candidate not found');
    if (!candidate.resumeObjectKey) throw new NotFoundException('No resume is attached to this candidate');
    const result = await this.s3.send(new GetObjectCommand({ Bucket: this.bucket, Key: candidate.resumeObjectKey }));
    if (!result.Body) throw new NotFoundException('Resume file not found in storage');
    return { body: result.Body };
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
