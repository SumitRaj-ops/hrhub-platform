import { Injectable, UnauthorizedException, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuthService {
  private readonly loginWindowMs = 15 * 60 * 1000;
  private readonly loginBlockMs = 15 * 60 * 1000;
  private lastAttemptCleanupAt = 0;
  private readonly refreshSessionDays = 30;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  private hashKey(scope: string, value: string) {
    return createHash('sha256').update(scope + ':' + value).digest('hex');
  }

  private loginKeys(email: string, ipAddress?: string) {
    const normalizedEmail = email.toLowerCase().trim();
    const keys = [
      { key: this.hashKey('email', normalizedEmail), maxFailures: 10, clearOnSuccess: true },
      { key: this.hashKey('pair', (ipAddress || 'unknown-ip') + ':' + normalizedEmail), maxFailures: 5, clearOnSuccess: true },
    ];
    if (ipAddress && ipAddress !== 'unknown') {
      keys.push({ key: this.hashKey('ip', ipAddress), maxFailures: 30, clearOnSuccess: false });
    }
    return keys;
  }

  private async cleanupOldLoginAttempts() {
    const now = Date.now();
    if (now - this.lastAttemptCleanupAt < 60 * 60 * 1000) return;
    this.lastAttemptCleanupAt = now;
    await this.prisma.loginAttempt.deleteMany({
      where: { updatedAt: { lt: new Date(now - 30 * 24 * 60 * 60 * 1000) } },
    }).catch(() => undefined);
    await this.prisma.refreshSession.deleteMany({
      where: {
        OR: [
          { expiresAt: { lt: new Date(now - 30 * 24 * 60 * 60 * 1000) } },
          { revokedAt: { lt: new Date(now - 30 * 24 * 60 * 60 * 1000) } },
        ],
      },
    }).catch(() => undefined);
  }

  private async checkLoginLimit(keys: ReturnType<AuthService['loginKeys']>) {
    const attempts = await this.prisma.loginAttempt.findMany({
      where: { keyHash: { in: keys.map((item) => item.key) } },
      select: { blockedUntil: true },
    });
    const now = Date.now();
    if (attempts.some((attempt) => attempt.blockedUntil && attempt.blockedUntil.getTime() > now)) {
      throw new HttpException('Too many sign-in attempts. Try again in 15 minutes.', HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  private async recordFailedLogin(item: { key: string; maxFailures: number }) {
    const now = new Date();
    const cutoff = new Date(now.getTime() - this.loginWindowMs);
    await this.prisma.$transaction(async (tx) => {
      const current = await tx.loginAttempt.findUnique({ where: { keyHash: item.key } });
      if (!current || current.windowStartedAt < cutoff) {
        await tx.loginAttempt.upsert({
          where: { keyHash: item.key },
          create: { keyHash: item.key, failures: 1, windowStartedAt: now },
          update: { failures: 1, windowStartedAt: now, blockedUntil: null },
        });
        return;
      }
      const updated = await tx.loginAttempt.update({
        where: { keyHash: item.key },
        data: { failures: { increment: 1 } },
      });
      if (updated.failures >= item.maxFailures) {
        await tx.loginAttempt.update({
          where: { keyHash: item.key },
          data: { blockedUntil: new Date(now.getTime() + this.loginBlockMs) },
        });
      }
    });
  }

  private async createRefreshSession(userId: string, ipAddress?: string, userAgent?: string) {
    const refreshToken = randomBytes(48).toString('base64url');
    const tokenHash = createHash('sha256').update(refreshToken).digest('hex');
    const expiresAt = new Date(Date.now() + this.refreshSessionDays * 24 * 60 * 60 * 1000);
    await this.prisma.refreshSession.create({ data: { userId, tokenHash, expiresAt, ipAddress, userAgent } });
    return { refreshToken, expiresAt };
  }

  async refresh(refreshToken: string, ipAddress?: string, userAgent?: string) {
    await this.cleanupOldLoginAttempts();
    if (!refreshToken || refreshToken.length > 256) throw new UnauthorizedException('Session expired. Please sign in again.');
    const tokenHash = createHash('sha256').update(refreshToken).digest('hex');
    const session = await this.prisma.refreshSession.findUnique({
      where: { tokenHash },
      include: { user: { include: { userRoles: { include: { role: true } } } } },
    });
    const now = new Date();
    if (!session || session.revokedAt || session.expiresAt <= now || session.user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Session expired. Please sign in again.');
    }
    const nextRefreshToken = randomBytes(48).toString('base64url');
    const nextHash = createHash('sha256').update(nextRefreshToken).digest('hex');
    const nextExpiresAt = new Date(now.getTime() + this.refreshSessionDays * 24 * 60 * 60 * 1000);
    await this.prisma.$transaction(async (tx) => {
      const revoked = await tx.refreshSession.updateMany({
        where: { id: session.id, revokedAt: null, expiresAt: { gt: now } },
        data: { revokedAt: now, replacedByHash: nextHash },
      });
      if (revoked.count !== 1) throw new UnauthorizedException('Session already used. Please sign in again.');
      await tx.refreshSession.create({ data: { userId: session.userId, tokenHash: nextHash, expiresAt: nextExpiresAt, ipAddress, userAgent } });
    });
    const user = session.user;
    const roles = user.userRoles.map((item) => item.role.name);
    const accessToken = await this.jwt.signAsync({ sub: user.id, email: user.email, tokenVersion: user.tokenVersion, roles });
    return { accessToken, refreshToken: nextRefreshToken, expiresIn: this.config.get<string>('JWT_EXPIRES_IN', '15m') };
  }
  async login(email: string, password: string, ipAddress?: string, userAgent?: string) {
    await this.cleanupOldLoginAttempts();
    const normalizedEmail = email.toLowerCase().trim();
    const keys = this.loginKeys(normalizedEmail, ipAddress);
    await this.checkLoginLimit(keys);

    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: { userRoles: { include: { role: true } } },
    });

    if (!user || user.status !== 'ACTIVE') {
      await Promise.all(keys.map((item) => this.recordFailedLogin(item)));
      throw new UnauthorizedException('Invalid email or password');
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      await Promise.all(keys.map((item) => this.recordFailedLogin(item)));
      throw new UnauthorizedException('Invalid email or password');
    }
    await this.prisma.loginAttempt.deleteMany({
      where: { keyHash: { in: keys.filter((item) => item.clearOnSuccess).map((item) => item.key) } },
    });

    const roles = user.userRoles.map((item) => item.role.name);
    const { refreshToken } = await this.createRefreshSession(user.id, ipAddress, userAgent);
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
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: this.config.get<string>('JWT_EXPIRES_IN', '15m'),
      user: { id: user.id, email: user.email, roles },
    };
  }

  async logoutWithRefreshToken(refreshToken: string, ipAddress?: string, userAgent?: string) {
    if (!refreshToken || refreshToken.length > 256) return { success: true, message: 'Signed out successfully' };
    const tokenHash = createHash('sha256').update(refreshToken).digest('hex');
    const session = await this.prisma.refreshSession.findUnique({ where: { tokenHash }, select: { userId: true } });
    if (!session) return { success: true, message: 'Signed out successfully' };
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: session.userId }, data: { tokenVersion: { increment: 1 } } }),
      this.prisma.refreshSession.updateMany({ where: { userId: session.userId, revokedAt: null }, data: { revokedAt: new Date() } }),
      this.prisma.auditLog.create({ data: { actorUserId: session.userId, action: 'AUTH_LOGOUT', entityType: 'User', entityId: session.userId, ipAddress, userAgent } }),
    ]);
    return { success: true, message: 'Signed out successfully' };
  }
  async logout(userId: string, ipAddress?: string, userAgent?: string) {
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: userId }, data: { tokenVersion: { increment: 1 } } }),
      this.prisma.refreshSession.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } }),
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
