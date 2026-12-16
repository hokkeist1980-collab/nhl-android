import { BadRequestException } from '@nestjs/common';
import { UsersService } from './users.service';

function createService() {
  const prisma: any = {
    user: { findUnique: jest.fn(), delete: jest.fn().mockResolvedValue({}) },
    userPreferences: { upsert: jest.fn().mockResolvedValue({}) },
  };
  const service = new UsersService(prisma);
  return { service, prisma };
}

describe('UsersService.updatePreferences', () => {
  it('only passes whitelisted fields to the database', async () => {
    const { service, prisma } = createService();
    const craftedBody = { userId: 'someone-else', notificationsEnabled: false, role: 'admin' } as any;

    await service.updatePreferences('u1', craftedBody);

    expect(prisma.userPreferences.upsert).toHaveBeenCalledWith({
      where: { userId: 'u1' },
      create: { userId: 'u1', notificationsEnabled: false },
      update: { notificationsEnabled: false },
    });
  });

  it('rejects an invalid IANA time zone', async () => {
    const { service, prisma } = createService();

    await expect(service.updatePreferences('u1', { timezone: 'Mars/Olympus' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.userPreferences.upsert).not.toHaveBeenCalled();
  });

  it('accepts a valid IANA time zone', async () => {
    const { service, prisma } = createService();

    await service.updatePreferences('u1', { timezone: 'Europe/Moscow' });

    expect(prisma.userPreferences.upsert).toHaveBeenCalledWith({
      where: { userId: 'u1' },
      create: { userId: 'u1', timezone: 'Europe/Moscow' },
      update: { timezone: 'Europe/Moscow' },
    });
  });

  it('creates default preferences when the payload is empty', async () => {
    const { service, prisma } = createService();

    await service.updatePreferences('u1', {});

    expect(prisma.userPreferences.upsert).toHaveBeenCalledWith({
      where: { userId: 'u1' },
      create: { userId: 'u1' },
      update: {},
    });
  });
});

describe('UsersService.deleteAccount', () => {
  it('deletes the user row (related data cascades)', async () => {
    const { service, prisma } = createService();

    await expect(service.deleteAccount('u1')).resolves.toEqual({ ok: true });
    expect(prisma.user.delete).toHaveBeenCalledWith({ where: { id: 'u1' } });
  });
});
