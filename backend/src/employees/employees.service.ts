import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { ListEmployeesDto } from './dto/list-employees.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';

const employeeSelect = {
  id: true, employeeCode: true, firstName: true, lastName: true,
  workEmail: true, phone: true, dateOfJoining: true, dateOfExit: true,
  employmentStatus: true, branchId: true, departmentId: true,
  designationId: true, managerId: true, shiftId: true, createdAt: true, updatedAt: true,
  branch: { select: { id: true, name: true, code: true } },
  department: { select: { id: true, name: true, code: true } },
  designation: { select: { id: true, title: true, code: true } },
  manager: { select: { id: true, employeeCode: true, firstName: true, lastName: true } },
  shift: { select: { id: true, name: true, code: true, startTime: true, endTime: true, isActive: true } },
} satisfies Prisma.EmployeeSelect;

@Injectable()
export class EmployeesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateEmployeeDto, actor: AuthenticatedUser, ip?: string, userAgent?: string) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        if (dto.shiftId) {
          const shift = await tx.shift.findFirst({ where: { id: dto.shiftId, isActive: true }, select: { id: true } });
          if (!shift) throw new ConflictException('Selected shift is not active or does not exist');
        }
        const employee = await tx.employee.create({
          data: {
            ...dto,
            dateOfJoining: dto.dateOfJoining ? new Date(dto.dateOfJoining) : undefined,
            dateOfExit: dto.dateOfExit ? new Date(dto.dateOfExit) : undefined,
          },
          select: employeeSelect,
        });
        await tx.auditLog.create({
          data: {
            actorUserId: actor.userId, action: 'EMPLOYEE_CREATED',
            entityType: 'Employee', entityId: employee.id, ipAddress: ip,
            userAgent, metadata: { employeeCode: employee.employeeCode },
          },
        });
        return employee;
      });
    } catch (error) {
      this.handleWriteError(error);
    }
  }

  async list(query: ListEmployeesDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const where: Prisma.EmployeeWhereInput = {
      ...(query.employmentStatus ? { employmentStatus: query.employmentStatus } : {}),
      ...(query.search ? {
        OR: [
          { employeeCode: { contains: query.search, mode: 'insensitive' } },
          { firstName: { contains: query.search, mode: 'insensitive' } },
          { lastName: { contains: query.search, mode: 'insensitive' } },
          { workEmail: { contains: query.search, mode: 'insensitive' } },
        ],
      } : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.employee.findMany({
        where, select: employeeSelect, orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit, take: limit,
      }),
      this.prisma.employee.count({ where }),
    ]);
    return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async findOne(id: string) {
    const employee = await this.prisma.employee.findUnique({ where: { id }, select: employeeSelect });
    if (!employee) throw new NotFoundException('Employee not found');
    return employee;
  }

  async myProfile(userId: string) {
    const employee = await this.prisma.employee.findUnique({
      where: { userId }, select: employeeSelect,
    });
    if (!employee) throw new NotFoundException('Employee profile is not linked to this account');
    return employee;
  }

  async update(id: string, dto: UpdateEmployeeDto, actor: AuthenticatedUser, ip?: string, userAgent?: string) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const existing = await tx.employee.findUnique({ where: { id }, select: { id: true } });
        if (!existing) throw new NotFoundException('Employee not found');
        if (dto.shiftId) {
          const shift = await tx.shift.findFirst({ where: { id: dto.shiftId, isActive: true }, select: { id: true } });
          if (!shift) throw new ConflictException('Selected shift is not active or does not exist');
        }
        const employee = await tx.employee.update({
          where: { id },
          data: {
            ...dto,
            dateOfJoining: dto.dateOfJoining ? new Date(dto.dateOfJoining) : undefined,
            dateOfExit: dto.dateOfExit ? new Date(dto.dateOfExit) : undefined,
          },
          select: employeeSelect,
        });
        await tx.auditLog.create({
          data: {
            actorUserId: actor.userId, action: 'EMPLOYEE_UPDATED',
            entityType: 'Employee', entityId: employee.id, ipAddress: ip,
            userAgent, metadata: { employeeCode: employee.employeeCode },
          },
        });
        return employee;
      });
    } catch (error) {
      this.handleWriteError(error);
    }
  }

  private handleWriteError(error: unknown): never {
    if (error instanceof NotFoundException) throw error;
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictException('Employee code or work email already exists');
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
      throw new ConflictException('A selected branch, department, designation or manager is invalid');
    }
    throw error;
  }
}
