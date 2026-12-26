import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../prisma/prisma.service';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';

type PermissionUser = { userId: string };

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required?.length) return true;

    const user = context.switchToHttp().getRequest().user as PermissionUser | undefined;
    if (!user?.userId) return false;

    const assignments = await this.prisma.userRole.findMany({
      where: { userId: user.userId },
      select: { roleId: true },
    });
    const roleIds = assignments.map((item) => item.roleId);
    if (!roleIds.length) return false;

    const granted = await this.prisma.permission.findMany({
      where: { roles: { some: { roleId: { in: roleIds } } } },
      select: { key: true },
    });
    const grantedKeys = new Set(granted.map((item) => item.key));
    return required.every((key) => grantedKeys.has(key));
  }
}
