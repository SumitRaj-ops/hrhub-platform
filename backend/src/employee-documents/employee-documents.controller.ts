import {
  BadRequestException, Controller, Delete, Get, Headers, Ip, Param, ParseUUIDPipe,
  Post, Query, UploadedFile, UseGuards, UseInterceptors, StreamableFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { Readable } from 'stream';
import { AuthenticatedUser, CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { EmployeeDocumentsService } from './employee-documents.service';

@Controller('employees/:employeeId/documents')
@UseGuards(JwtAuthGuard, RolesGuard)
export class EmployeeDocumentsController {
  constructor(private readonly documents: EmployeeDocumentsService) {}

  @Get()
  list(@Param('employeeId', ParseUUIDPipe) employeeId: string, @CurrentUser() user: AuthenticatedUser) {
    return this.documents.list(employeeId, user);
  }

  @Post()
  @UseInterceptors(FileInterceptor('file', {
    storage: memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  }))
  upload(
    @Param('employeeId', ParseUUIDPipe) employeeId: string,
    @UploadedFile() file: { buffer: Buffer; size: number; mimetype: string },
    @Query('documentType') documentType: string,
    @Query('displayName') displayName: string,
    @Query('expiresAt') expiresAt: string | undefined,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string,
    @Headers('user-agent') userAgent?: string,
  ) {
    if (!file) throw new BadRequestException('Select a document file');
    return this.documents.upload(employeeId, file, documentType, displayName, expiresAt, user, ip, userAgent);
  }

  @Get(':documentId/download')
  async download(
    @Param('employeeId', ParseUUIDPipe) employeeId: string,
    @Param('documentId', ParseUUIDPipe) documentId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const result = await this.documents.download(employeeId, documentId, user);
    return new StreamableFile(result.body as unknown as Readable, {
      type: result.mimeType,
      disposition: `attachment; filename="${result.fileName.replace(/["\\\\\r\n]/g, '_')}"`,
    });
  }

  @Delete(':documentId')
  remove(
    @Param('employeeId', ParseUUIDPipe) employeeId: string,
    @Param('documentId', ParseUUIDPipe) documentId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string,
    @Headers('user-agent') userAgent?: string,
  ) {
    return this.documents.remove(employeeId, documentId, user, ip, userAgent);
  }
}
