import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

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

  async updatePreferences(userId: string, data: { notificationsEnabled?: boolean; timezone?: string }) {
    return this.prisma.userPreferences.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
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
