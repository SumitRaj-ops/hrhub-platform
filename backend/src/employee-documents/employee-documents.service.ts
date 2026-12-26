import {
  BadRequestException, ForbiddenException, Injectable, NotFoundException, ServiceUnavailableException,
} from '@nestjs/common';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';
import { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';

const HR_ROLES = ['Super Admin', 'HR Admin', 'HR Executive'];
const ALLOWED_TYPES: Record<string, string[]> = {
  PDF: ['application/pdf'],
  IMAGE: ['image/jpeg', 'image/png'],
};
const MAX_BYTES = 10 * 1024 * 1024;

@Injectable()
export class EmployeeDocumentsService {
  private readonly s3?: S3Client;
  private readonly bucket = process.env.NEON_STORAGE_BUCKET || 'hrhub-employee-documents';

  constructor(private readonly prisma: PrismaService) {
    const endpoint = process.env.NEON_STORAGE_ENDPOINT;
    const accessKeyId = process.env.NEON_STORAGE_ACCESS_KEY_ID;
    const secretAccessKey = process.env.NEON_STORAGE_SECRET_ACCESS_KEY;
    const region = process.env.NEON_STORAGE_REGION || 'us-east-2';
    if (endpoint && accessKeyId && secretAccessKey) {
      this.s3 = new S3Client({
        endpoint, region, forcePathStyle: true,
        credentials: { accessKeyId, secretAccessKey },
      });
    }
  }

  private isHr(user: AuthenticatedUser) {
    return user.roles.some((role) => HR_ROLES.includes(role));
  }

  private async authorize(employeeId: string, user: AuthenticatedUser, write = false) {
    if (this.isHr(user)) return;
    if (write) throw new ForbiddenException('Only HR can upload or delete employee documents');
    const employee = await this.prisma.employee.findFirst({
      where: { id: employeeId, userId: user.userId }, select: { id: true },
    });
    if (!employee) throw new ForbiddenException('You can only view your own documents');
  }

  async list(employeeId: string, user: AuthenticatedUser) {
    await this.authorize(employeeId, user);
    const employee = await this.prisma.employee.findUnique({ where: { id: employeeId }, select: { id: true } });
    if (!employee) throw new NotFoundException('Employee not found');
    return this.prisma.employeeDocument.findMany({
      where: { employeeId },
      select: {
        id: true, employeeId: true, documentType: true, displayName: true,
        mimeType: true, sizeBytes: true, expiresAt: true, createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async upload(
    employeeId: string, file: { buffer: Buffer; size: number; mimetype: string }, documentType: string, displayName: string,
    expiresAt: string | undefined, user: AuthenticatedUser, ip?: string, userAgent?: string,
  ) {
    await this.authorize(employeeId, user, true);
    if (!this.s3) throw new ServiceUnavailableException('Private document storage is not configured on the API');
    const normalizedType = documentType?.toUpperCase();
    const allowed = ALLOWED_TYPES[normalizedType];
    if (!allowed || !allowed.includes(file.mimetype)) {
      throw new BadRequestException('Only PDF, JPG and PNG documents are allowed');
    }
    if (!file?.buffer || !Number.isInteger(file.size) || file.size <= 0 || file.buffer.length !== file.size) {
      throw new BadRequestException('The uploaded file is empty or invalid');
    }
    if (file.size > MAX_BYTES) throw new BadRequestException('Maximum file size is 10 MB');

    // Never trust the browser-supplied MIME type alone: verify the actual file signature.
    const isPdf = file.buffer.subarray(0, 5).toString('ascii') === '%PDF-';
    const isPng = file.buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const isJpeg = file.buffer.length >= 3
      && file.buffer[0] === 0xff && file.buffer[1] === 0xd8 && file.buffer[2] === 0xff;
    const signatureMatches = file.mimetype === 'application/pdf' ? isPdf
      : file.mimetype === 'image/png' ? isPng
      : file.mimetype === 'image/jpeg' ? isJpeg : false;
    if (!signatureMatches) {
      throw new BadRequestException('File content does not match its declared PDF, JPG or PNG type');
    }
    if ((normalizedType === 'PDF' && !isPdf) || (normalizedType === 'IMAGE' && !(isPng || isJpeg))) {
      throw new BadRequestException('Selected document type does not match the uploaded file');
    }
    if (!displayName?.trim() || displayName.trim().length > 120) {
      throw new BadRequestException('Document name is required and must be 120 characters or less');
    }
    const employee = await this.prisma.employee.findUnique({ where: { id: employeeId }, select: { id: true } });
    if (!employee) throw new NotFoundException('Employee not found');
    const expiry = expiresAt ? new Date(expiresAt) : undefined;
    if (expiry && Number.isNaN(expiry.getTime())) throw new BadRequestException('Invalid expiry date');
    const extension = file.mimetype === 'application/pdf' ? 'pdf' : file.mimetype === 'image/png' ? 'png' : 'jpg';
    const objectKey = `employees/${employeeId}/${randomUUID()}.${extension}`;
    await this.s3.send(new PutObjectCommand({
      Bucket: this.bucket, Key: objectKey, Body: file.buffer,
      ContentType: file.mimetype, ContentLength: file.size,
      ServerSideEncryption: 'AES256',
    }));
    try {
      const document = await this.prisma.$transaction(async (tx) => {
        const created = await tx.employeeDocument.create({
          data: {
            employeeId, documentType: documentType.toUpperCase(), displayName: displayName.trim(),
            objectKey, mimeType: file.mimetype, sizeBytes: file.size,
            uploadedById: user.userId, expiresAt: expiry,
          },
          select: {
            id: true, employeeId: true, documentType: true, displayName: true,
            mimeType: true, sizeBytes: true, expiresAt: true, createdAt: true,
          },
        });
        await tx.auditLog.create({
          data: {
            actorUserId: user.userId, action: 'EMPLOYEE_DOCUMENT_UPLOADED',
            entityType: 'EmployeeDocument', entityId: created.id, ipAddress: ip, userAgent,
            metadata: { employeeId, documentType: documentType.toUpperCase(), sizeBytes: file.size },
          },
        });
        return created;
      });
      return document;
    } catch (error) {
      await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: objectKey })).catch(() => undefined);
      throw error;
    }
  }

  async download(employeeId: string, documentId: string, user: AuthenticatedUser) {
    await this.authorize(employeeId, user);
    if (!this.s3) throw new ServiceUnavailableException('Private document storage is not configured on the API');
    const document = await this.prisma.employeeDocument.findFirst({ where: { id: documentId, employeeId } });
    if (!document) throw new NotFoundException('Document not found');
    const result = await this.s3.send(new GetObjectCommand({ Bucket: this.bucket, Key: document.objectKey }));
    if (!result.Body) throw new NotFoundException('Document file not found in storage');
    return { body: result.Body, mimeType: document.mimeType, fileName: document.displayName };
  }

  async remove(employeeId: string, documentId: string, user: AuthenticatedUser, ip?: string, userAgent?: string) {
    await this.authorize(employeeId, user, true);
    if (!this.s3) throw new ServiceUnavailableException('Private document storage is not configured on the API');
    const document = await this.prisma.employeeDocument.findFirst({ where: { id: documentId, employeeId } });
    if (!document) throw new NotFoundException('Document not found');
    await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: document.objectKey }));
    await this.prisma.$transaction([
      this.prisma.employeeDocument.delete({ where: { id: documentId } }),
      this.prisma.auditLog.create({
        data: {
          actorUserId: user.userId, action: 'EMPLOYEE_DOCUMENT_DELETED',
          entityType: 'EmployeeDocument', entityId: documentId, ipAddress: ip, userAgent,
          metadata: { employeeId, documentType: document.documentType },
        },
      }),
    ]);
    return { success: true };
  }
}
