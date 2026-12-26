import { Body, Controller, Get, Headers, Ip, Post, Req, Res, UseGuards, UnauthorizedException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser, AuthenticatedUser } from './decorators/current-user.decorator';

const REFRESH_COOKIE = 'hrhub_refresh';
const COOKIE_PATH = '/api/v1/auth';
const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: COOKIE_PATH,
});

function readRefreshCookie(request: Request) {
  const raw = request.headers.cookie || '';
  const entry = raw.split(';').map((part) => part.trim()).find((part) => part.startsWith(REFRESH_COOKIE + '='));
  return entry ? decodeURIComponent(entry.slice(REFRESH_COOKIE.length + 1)) : '';
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  async login(
    @Body() dto: LoginDto,
    @Ip() ip: string,
    @Headers('user-agent') userAgent: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.auth.login(dto.email, dto.password, ip, userAgent);
    response.cookie(REFRESH_COOKIE, result.refreshToken, {
      ...cookieOptions(),
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });
    const { refreshToken: _refreshToken, ...publicResult } = result;
    return publicResult;
  }

  @Post('refresh')
  async refresh(
    @Req() request: Request,
    @Ip() ip: string,
    @Headers('user-agent') userAgent: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ) {
    const token = readRefreshCookie(request);
    if (!token) throw new UnauthorizedException('Session expired. Please sign in again.');
    const result = await this.auth.refresh(token, ip, userAgent);
    response.cookie(REFRESH_COOKIE, result.refreshToken, {
      ...cookieOptions(),
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });
    return { accessToken: result.accessToken, tokenType: 'Bearer', expiresIn: result.expiresIn };
  }

  @Post('logout')
  async logout(
    @Req() request: Request,
    @Ip() ip: string,
    @Headers('user-agent') userAgent: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ) {
    const token = readRefreshCookie(request);
    response.clearCookie(REFRESH_COOKIE, cookieOptions());
    return this.auth.logoutWithRefreshToken(token, ip, userAgent);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser) {
    return user;
  }
}
