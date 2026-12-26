import { Injectable, UnauthorizedException, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';

type LoginAttempt = { failures: number; windowStartedAt: number; blockedUntil: number };
@Injectable()
export class AuthService {
  private readonly loginAttempts = new Map<string, LoginAttempt>();
  private readonly maxLoginFailures = 5;
  private readonly loginWindowMs = 15 * 60 * 1000;
  private readonly loginBlockMs = 15 * 60 * 1000;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  private attemptKey(email: string, ipAddress?: string) {
    return (ipAddress || 'unknown-ip') + ':' + email.toLowerCase().trim();
  }

  private checkLoginLimit(key: string) {
    const now = Date.now();
    const attempt = this.loginAttempts.get(key);
    if (attempt?.blockedUntil && attempt.blockedUntil > now) {
      throw new HttpException('Too many sign-in attempts. Try again in 15 minutes.', HttpStatus.TOO_MANY_REQUESTS);
    }
    if (this.loginAttempts.size > 10000) {
      for (const [storedKey, value] of this.loginAttempts) {
        if (value.blockedUntil < now && now - value.windowStartedAt > this.loginWindowMs) this.loginAttempts.delete(storedKey);
        if (this.loginAttempts.size <= 8000) break;
      }
    }
  }

  private recordFailedLogin(key: string) {
    const now = Date.now();
    const current = this.loginAttempts.get(key);
    const attempt = !current || now - current.windowStartedAt > this.loginWindowMs
      ? { failures: 0, windowStartedAt: now, blockedUntil: 0 }
      : current;
    attempt.failures += 1;
    if (attempt.failures >= this.maxLoginFailures) attempt.blockedUntil = now + this.loginBlockMs;
    this.loginAttempts.set(key, attempt);
  }

  async login(email: string, password: string, ipAddress?: string, userAgent?: string) {
    const normalizedEmail = email.toLowerCase().trim();
    const key = this.attemptKey(normalizedEmail, ipAddress);
    this.checkLoginLimit(key);

    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: { userRoles: { include: { role: true } } },
    });

    if (!user || user.status !== 'ACTIVE') {
      this.recordFailedLogin(key);
      throw new UnauthorizedException('Invalid email or password');
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      this.recordFailedLogin(key);
      throw new UnauthorizedException('Invalid email or password');
    }
    this.loginAttempts.delete(key);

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
