import { Body, Controller, Get, Patch, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UsersService } from './users.service';

@ApiTags('users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class UsersController {
  constructor(private users: UsersService) {}

  @Get('me')
  me(@Req() req: any) {
    return this.users.me(req.user.id);
  }

  @Patch('me/preferences')
  updatePrefs(@Req() req: any, @Body() body: { notificationsEnabled?: boolean; timezone?: string }) {
    return this.users.updatePreferences(req.user.id, body);
  }

  @Get('favorites/teams')
  listTeams(@Req() req: any) {
    return this.users.listFavoriteTeams(req.user.id);
  }

  @Patch('favorites/teams/:abbrev')
  addTeam(@Req() req: any) {
    const abbrev = String(req.params.abbrev).toUpperCase();
    return this.users.addFavoriteTeam(req.user.id, abbrev);
  }

  @Patch('favorites/games/:gameId')
  addGame(@Req() req: any) {
    return this.users.addFavoriteGame(req.user.id, Number(req.params.gameId));
  }

  @Get('favorites/games')
  listGames(@Req() req: any) {
    return this.users.listFavoriteGames(req.user.id);
  }
}
