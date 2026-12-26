import { Injectable, UnauthorizedException, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { createHash } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuthService {
  private readonly maxLoginFailures = 5;
  private readonly loginWindowMs = 15 * 60 * 1000;
  private readonly loginBlockMs = 15 * 60 * 1000;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  private attemptKey(email: string, ipAddress?: string) {
    return createHash('sha256').update((ipAddress || 'unknown-ip') + ':' + email.toLowerCase().trim()).digest('hex');
  }

  private async checkLoginLimit(key: string) {
    const attempt = await this.prisma.loginAttempt.findUnique({ where: { keyHash: key } });
    if (attempt?.blockedUntil && attempt.blockedUntil.getTime() > Date.now()) {
      throw new HttpException('Too many sign-in attempts. Try again in 15 minutes.', HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  private async recordFailedLogin(key: string) {
    const now = new Date();
    const cutoff = new Date(now.getTime() - this.loginWindowMs);
    await this.prisma.$transaction(async (tx) => {
      const current = await tx.loginAttempt.findUnique({ where: { keyHash: key } });
      if (!current || current.windowStartedAt < cutoff) {
        await tx.loginAttempt.upsert({
          where: { keyHash: key },
          create: { keyHash: key, failures: 1, windowStartedAt: now },
          update: { failures: 1, windowStartedAt: now, blockedUntil: null },
        });
        return;
      }
      const updated = await tx.loginAttempt.update({
        where: { keyHash: key },
        data: { failures: { increment: 1 } },
      });
      if (updated.failures >= this.maxLoginFailures) {
        await tx.loginAttempt.update({
          where: { keyHash: key },
          data: { blockedUntil: new Date(now.getTime() + this.loginBlockMs) },
        });
      }
    });
  }

  async login(email: string, password: string, ipAddress?: string, userAgent?: string) {
    const normalizedEmail = email.toLowerCase().trim();
    const key = this.attemptKey(normalizedEmail, ipAddress);
    await this.checkLoginLimit(key);

    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: { userRoles: { include: { role: true } } },
    });

    if (!user || user.status !== 'ACTIVE') {
      await this.recordFailedLogin(key);
      throw new UnauthorizedException('Invalid email or password');
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      await this.recordFailedLogin(key);
      throw new UnauthorizedException('Invalid email or password');
    }
    await this.prisma.loginAttempt.deleteMany({ where: { keyHash: key } });

    const roles = user.userRoles.map((item) => item.role.name);
    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      email: user.email,
      tokenVersion: user.tokenVersion,
      roles,
    });

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      }),
      this.prisma.auditLog.create({
        data: {
          actorUserId: user.id,
          action: 'AUTH_LOGIN',
          entityType: 'User',
          entityId: user.id,
          ipAddress,
          userAgent,
        },
      }),
    ]);

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: this.config.get<string>('JWT_EXPIRES_IN', '15m'),
      user: { id: user.id, email: user.email, roles },
    };
  }
  async logout(userId: string, ipAddress?: string, userAgent?: string) {
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: userId }, data: { tokenVersion: { increment: 1 } } }),
      this.prisma.auditLog.create({
        data: {
          actorUserId: userId,
          action: 'AUTH_LOGOUT',
          entityType: 'User',
          entityId: userId,
          ipAddress,
          userAgent,
        },
      }),
    ]);
    return { success: true, message: 'Signed out successfully' };
  }
}
