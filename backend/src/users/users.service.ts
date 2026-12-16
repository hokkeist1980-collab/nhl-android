import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdatePreferencesDto } from './dto/update-preferences.dto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        role: true,
        displayName: true,
        createdAt: true,
        preferences: true,
      },
    });
    return user;
  }

  async deleteAccount(userId: string) {
    // Cascades to refresh tokens, favorites and preferences (see schema.prisma).
    await this.prisma.user.delete({ where: { id: userId } });
    return { ok: true };
  }

  async updatePreferences(userId: string, data: UpdatePreferencesDto) {
    // Whitelist fields explicitly: the DTO is the only trusted source, so a
    // crafted body can never set userId or any other column.
    const payload: { notificationsEnabled?: boolean; timezone?: string } = {};
    if (typeof data.notificationsEnabled === 'boolean') {
      payload.notificationsEnabled = data.notificationsEnabled;
    }
    if (typeof data.timezone === 'string') {
      try {
        new Intl.DateTimeFormat('en-US', { timeZone: data.timezone });
      } catch {
        throw new BadRequestException('timezone must be a valid IANA time zone name');
      }
      payload.timezone = data.timezone;
    }
    if (Object.keys(payload).length === 0) {
      return this.prisma.userPreferences.upsert({ where: { userId }, create: { userId }, update: {} });
    }
    return this.prisma.userPreferences.upsert({
      where: { userId },
      create: { userId, ...payload },
      update: payload,
    });
  }

  async listFavoriteTeams(userId: string) {
    return this.prisma.favoriteTeam.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } });
  }

  async addFavoriteTeam(userId: string, teamAbbrev: string) {
    return this.prisma.favoriteTeam.upsert({
      where: { userId_teamAbbrev: { userId, teamAbbrev } },
      create: { userId, teamAbbrev },
      update: {},
    });
  }

  async listFavoriteGames(userId: string) {
    return this.prisma.favoriteGame.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
  }

  async addFavoriteGame(userId: string, gameId: number) {
    return this.prisma.favoriteGame.upsert({
      where: { userId_gameId: { userId, gameId } },
      create: { userId, gameId },
      update: {},
    });
  }
}
