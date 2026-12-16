import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { AuthService, parseDurationMs } from './auth.service';

jest.mock('argon2', () => ({
  hash: jest.fn().mockResolvedValue('hashed-password'),
  verify: jest.fn().mockResolvedValue(true),
}));

function createService() {
  const prisma: any = {
    user: { findUnique: jest.fn(), create: jest.fn() },
    userPreferences: { create: jest.fn().mockResolvedValue({}) },
    refreshToken: {
      findFirst: jest.fn(),
      updateMany: jest.fn(),
      create: jest.fn().mockResolvedValue({}),
    },
    $transaction: jest.fn(),
  };
  prisma.$transaction.mockImplementation(async (cb: (tx: any) => unknown) => cb(prisma));

  const jwt = { signAsync: jest.fn().mockResolvedValue('access-token') };
  const config = {
    get: jest.fn((key: string) => {
      if (key === 'JWT_ACCESS_EXPIRES_IN') return '15m';
      if (key === 'JWT_REFRESH_EXPIRES_IN') return '30d';
      return undefined;
    }),
  };
  const service = new AuthService(prisma, jwt as any, config as any);
  return { service, prisma, jwt };
}

describe('parseDurationMs', () => {
  it('parses supported units', () => {
    expect(parseDurationMs('30d', '30d')).toBe(30 * 24 * 60 * 60 * 1000);
    expect(parseDurationMs('12h', '30d')).toBe(12 * 60 * 60 * 1000);
    expect(parseDurationMs('45m', '30d')).toBe(45 * 60 * 1000);
    expect(parseDurationMs('60s', '30d')).toBe(60 * 1000);
  });

  it('falls back on missing or invalid values', () => {
    expect(parseDurationMs(undefined, '30d')).toBe(30 * 24 * 60 * 60 * 1000);
    expect(parseDurationMs('soon', '12h')).toBe(12 * 60 * 60 * 1000);
    expect(parseDurationMs('-5d', '1d')).toBe(24 * 60 * 60 * 1000);
    expect(parseDurationMs('', '30d')).toBe(30 * 24 * 60 * 60 * 1000);
  });
});

describe('AuthService.register', () => {
  it('creates the user and default preferences atomically', async () => {
    const { service, prisma } = createService();
    const created = { id: 'u1', email: 'fan@example.com', role: 'user', displayName: null, createdAt: new Date() };
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue(created);

    const result = await service.register({ email: ' Fan@Example.com ', password: 'password123' });

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.user.create).toHaveBeenCalledWith({
      data: { email: 'fan@example.com', passwordHash: 'hashed-password' },
      select: { id: true, email: true, role: true, displayName: true, createdAt: true },
    });
    expect(prisma.userPreferences.create).toHaveBeenCalledWith({ data: { userId: 'u1' } });
    expect(result.user).toBe(created);
    expect(result.tokens).toEqual({ accessToken: 'access-token', refreshToken: expect.any(String) });
  });

  it('rejects an already registered email before hashing', async () => {
    const { service, prisma } = createService();
    prisma.user.findUnique.mockResolvedValue({ id: 'u1' });

    await expect(service.register({ email: 'fan@example.com', password: 'password123' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it('maps a concurrent unique-constraint race to 400', async () => {
    const { service, prisma } = createService();
    prisma.user.findUnique.mockResolvedValue(null);
    const uniqueError = Object.assign(new Error('Unique constraint failed'), { code: 'P2002' });
    prisma.user.create.mockRejectedValue(uniqueError);

    await expect(service.register({ email: 'fan@example.com', password: 'password123' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});

describe('AuthService.refresh', () => {
  const stored = {
    id: 'rt1',
    user: { id: 'u1', email: 'fan@example.com', role: 'user', displayName: null },
  };

  it('rotates the token when it wins the atomic revoke', async () => {
    const { service, prisma } = createService();
    prisma.refreshToken.findFirst.mockResolvedValue(stored);
    prisma.refreshToken.updateMany.mockResolvedValue({ count: 1 });

    const result = await service.refresh('old-refresh-token');

    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { id: 'rt1', revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(result.tokens.accessToken).toBe('access-token');
    expect(result.user.email).toBe('fan@example.com');
  });

  it('rejects a refresh token already revoked by a concurrent request', async () => {
    const { service, prisma } = createService();
    prisma.refreshToken.findFirst.mockResolvedValue(stored);
    prisma.refreshToken.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.refresh('old-refresh-token')).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.refreshToken.create).not.toHaveBeenCalled();
  });

  it('rejects unknown or expired tokens', async () => {
    const { service, prisma } = createService();
    prisma.refreshToken.findFirst.mockResolvedValue(null);

    await expect(service.refresh('missing')).rejects.toBeInstanceOf(UnauthorizedException);
  });
});

describe('AuthService.login', () => {
  it('rejects unknown emails', async () => {
    const { service, prisma } = createService();
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(service.login({ email: 'nobody@example.com', password: 'password123' })).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
