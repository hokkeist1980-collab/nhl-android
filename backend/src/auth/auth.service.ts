import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { createHash, randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto, RegisterDto } from './dto/auth.dto';

function hashRefresh(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (existing) throw new BadRequestException('Email already registered');
    const passwordHash = await argon2.hash(dto.password);
    const user = await this.prisma.user.create({
      data: { email: dto.email.toLowerCase(), passwordHash },
      select: { id: true, email: true, role: true, displayName: true, createdAt: true },
    });
    await this.prisma.userPreferences.create({ data: { userId: user.id } });
    return { user, tokens: await this.issueTokens(user.id, user.email, user.role) };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (!user) throw new UnauthorizedException('Invalid credentials');
    const ok = await argon2.verify(user.passwordHash, dto.password);
    if (!ok) throw new UnauthorizedException('Invalid credentials');
    return {
      user: { id: user.id, email: user.email, role: user.role, displayName: user.displayName, createdAt: user.createdAt },
      tokens: await this.issueTokens(user.id, user.email, user.role),
    };
  }

  async refresh(refreshToken: string) {
    const tokenHash = hashRefresh(refreshToken);
    const stored = await this.prisma.refreshToken.findFirst({
      where: { tokenHash, revokedAt: null, expiresAt: { gt: new Date() } },
      include: { user: true },
    });
    if (!stored) throw new UnauthorizedException('Invalid refresh token');
    await this.prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });
    return {
      user: { id: stored.user.id, email: stored.user.email, role: stored.user.role, displayName: stored.user.displayName },
      tokens: await this.issueTokens(stored.user.id, stored.user.email, stored.user.role),
    };
  }

  async logout(refreshToken: string) {
    const tokenHash = hashRefresh(refreshToken);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { ok: true };
  }

  private async issueTokens(userId: string, email: string, role: string) {
    const payload = { sub: userId, email, role };
    const accessToken = await this.jwt.signAsync(payload, {
      secret: this.config.get<string>('JWT_ACCESS_SECRET'),
      expiresIn: this.config.get<string>('JWT_ACCESS_EXPIRES_IN') || '15m',
    });
    const refreshToken = randomUUID() + '.' + randomUUID();
    const ttl = this.config.get<string>('JWT_REFRESH_EXPIRES_IN') || '30d';
    const days = ttl.endsWith('d') ? parseInt(ttl, 10) : 30;
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    await this.prisma.refreshToken.create({
      data: { userId, tokenHash: hashRefresh(refreshToken), expiresAt },
    });
    return { accessToken, refreshToken };
  }
}
