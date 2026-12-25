import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { CreateBranchDto } from './dto/create-branch.dto';
import { UpdateBranchDto } from './dto/update-branch.dto';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';
import { CreateDesignationDto } from './dto/create-designation.dto';
import { UpdateDesignationDto } from './dto/update-designation.dto';

@Injectable()
export class OrganizationService {
  constructor(private readonly prisma: PrismaService) {}

  listBranches() {
    return this.prisma.branch.findMany({ orderBy: { name: 'asc' } });
  }

  async createBranch(dto: CreateBranchDto, actor: AuthenticatedUser) {
    return this.write(async (tx) => {
      const item = await tx.branch.create({ data: dto });
      await this.audit(tx, actor, 'BRANCH_CREATED', 'Branch', item.id, item.code);
      return item;
    });
  }

  async updateBranch(id: string, dto: UpdateBranchDto, actor: AuthenticatedUser) {
    return this.write(async (tx) => {
      await this.requireExists(tx, 'branch', id);
      const item = await tx.branch.update({ where: { id }, data: dto });
      await this.audit(tx, actor, 'BRANCH_UPDATED', 'Branch', item.id, item.code);
      return item;
    });
  }

  listDepartments() {
    return this.prisma.department.findMany({ orderBy: { name: 'asc' } });
  }

  async createDepartment(dto: CreateDepartmentDto, actor: AuthenticatedUser) {
    return this.write(async (tx) => {
      const item = await tx.department.create({ data: dto });
      await this.audit(tx, actor, 'DEPARTMENT_CREATED', 'Department', item.id, item.code);
      return item;
    });
  }

  async updateDepartment(id: string, dto: UpdateDepartmentDto, actor: AuthenticatedUser) {
    return this.write(async (tx) => {
      await this.requireExists(tx, 'department', id);
      const item = await tx.department.update({ where: { id }, data: dto });
      await this.audit(tx, actor, 'DEPARTMENT_UPDATED', 'Department', item.id, item.code);
      return item;
    });
  }

  listDesignations() {
    return this.prisma.designation.findMany({ orderBy: { title: 'asc' } });
  }

  async createDesignation(dto: CreateDesignationDto, actor: AuthenticatedUser) {
    return this.write(async (tx) => {
      const item = await tx.designation.create({ data: dto });
      await this.audit(tx, actor, 'DESIGNATION_CREATED', 'Designation', item.id, item.code);
      return item;
    });
  }

  async updateDesignation(id: string, dto: UpdateDesignationDto, actor: AuthenticatedUser) {
    return this.write(async (tx) => {
      await this.requireExists(tx, 'designation', id);
      const item = await tx.designation.update({ where: { id }, data: dto });
      await this.audit(tx, actor, 'DESIGNATION_UPDATED', 'Designation', item.id, item.code);
      return item;
    });
  }

  private async requireExists(tx: Prisma.TransactionClient, model: 'branch' | 'department' | 'designation', id: string) {
    const found = model === 'branch'
      ? await tx.branch.findUnique({ where: { id }, select: { id: true } })
      : model === 'department'
        ? await tx.department.findUnique({ where: { id }, select: { id: true } })
        : await tx.designation.findUnique({ where: { id }, select: { id: true } });
    if (!found) throw new NotFoundException(`${model} not found`);
  }

  private async audit(tx: Prisma.TransactionClient, actor: AuthenticatedUser, action: string, entityType: string, entityId: string, code: string) {
    await tx.auditLog.create({
      data: { actorUserId: actor.userId, action, entityType, entityId, metadata: { code } },
    });
  }

  private async write<T>(operation: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    try {
      return await this.prisma.$transaction(operation);
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('This code is already in use');
      }
      throw error;
    }
  }
}