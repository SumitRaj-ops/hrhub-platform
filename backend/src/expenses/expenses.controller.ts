import { BadRequestException, Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, StreamableFile, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { Readable } from 'stream';
import { AuthenticatedUser, CurrentUser } from '../auth/decorators/current-user.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { DecideExpenseDto } from './dto/decide-expense.dto';
import { ExpensesService } from './expenses.service';
const ACCESS_ROLES = ['Super Admin','HR Admin','HR Executive','Accounts','Department Manager','Field Supervisor','Employee'];
@Controller('expenses')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Roles(...ACCESS_ROLES)
export class ExpensesController {
  constructor(private readonly expenses: ExpensesService) {}
  @Get()
  @Permissions('expense.read')
  list(@CurrentUser() user: AuthenticatedUser) { return this.expenses.list(user); }
  @Post()
  @Permissions('expense.create')
  create(@Body() dto: CreateExpenseDto, @CurrentUser() user: AuthenticatedUser) { return this.expenses.create(dto,user); }
  @Post(':id/receipt')
  @Permissions('expense.create')
  @UseInterceptors(FileInterceptor('file',{storage:memoryStorage(),limits:{fileSize:5*1024*1024,files:1}}))
  uploadReceipt(@Param('id',ParseUUIDPipe) id:string,@UploadedFile() file:{buffer:Buffer;size:number;mimetype:string},@CurrentUser() user:AuthenticatedUser){
    if(!file) throw new BadRequestException('Select a receipt file');
    return this.expenses.uploadReceipt(id,file,user);
  }
  @Get(':id/receipt')
  @Permissions('expense.read')
  async downloadReceipt(@Param('id',ParseUUIDPipe) id:string,@CurrentUser() user:AuthenticatedUser){
    const result=await this.expenses.downloadReceipt(id,user);
    return new StreamableFile(result.body as unknown as Readable,{type:result.mimeType,disposition:`attachment; filename="${result.fileName.replace(/["\\\\\r\n]/g,'_')}"`});
  }
  @Patch(':id/decision')
  @Roles('Super Admin','HR Admin','HR Executive','Department Manager','Field Supervisor')
  @Permissions('expense.review')
  decide(@Param('id',ParseUUIDPipe) id:string,@Body() dto:DecideExpenseDto,@CurrentUser() user:AuthenticatedUser) { return this.expenses.decide(id,dto,user); }
  @Patch(':id/paid')
  @Roles('Super Admin','Accounts')
  @Permissions('expense.pay')
  markPaid(@Param('id',ParseUUIDPipe) id:string,@CurrentUser() user:AuthenticatedUser) { return this.expenses.markPaid(id,user); }
}