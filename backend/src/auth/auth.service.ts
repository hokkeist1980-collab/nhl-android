import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { createHash, randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto, RegisterDto } from './dto/auth.dto';

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function hashRefresh(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

const DURATION_UNITS_MS: Record<string, number> = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

/** Parses durations like "30d", "12h", "45m", "60s" into milliseconds. */
export function parseDurationMs(value: string | undefined, fallback: string): number {
  const match = /^(\d+)\s*([smhd])$/i.exec((value || '').trim());
  if (!match) return parseDurationMs(fallback, '30d');
  return Number(match[1]) * DURATION_UNITS_MS[match[2].toLowerCase()];
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const email = normalizeEmail(dto.email);
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) throw new BadRequestException('Email already registered');
    const passwordHash = await argon2.hash(dto.password);
    let user: { id: string; email: string; role: string; displayName: string | null; createdAt: Date };
    try {
      // User and default preferences are created atomically, so a failure in
      // either step never leaves a half-registered account behind.
      user = await this.prisma.$transaction(async (tx) => {
        const created = await tx.user.create({
          data: { email, passwordHash },
          select: { id: true, email: true, role: true, displayName: true, createdAt: true },
        });
        await tx.userPreferences.create({ data: { userId: created.id } });
        return created;
      });
    } catch (e) {
      // Concurrent registration with the same email: unique constraint race.
      if ((e as { code?: string } | null)?.code === 'P2002') {
        throw new BadRequestException('Email already registered');
      }
      throw e;
    }
    return { user, tokens: await this.issueTokens(user.id, user.email, user.role) };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: normalizeEmail(dto.email) } });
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
    // Atomic revoke: only one concurrent refresh request can win the token.
    // A second request with the same token sees count === 0 and is rejected
    // instead of issuing a second token pair (replay).
    const revoked = await this.prisma.refreshToken.updateMany({
      where: { id: stored.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (revoked.count !== 1) throw new UnauthorizedException('Invalid refresh token');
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
    const ttl = this.config.get<string>('JWT_REFRESH_EXPIRES_IN');
    const expiresAt = new Date(Date.now() + parseDurationMs(ttl, '30d'));
    await this.prisma.refreshToken.create({
      data: { userId, tokenHash: hashRefresh(refreshToken), expiresAt },
    });
    return { accessToken, refreshToken };
  }
}
