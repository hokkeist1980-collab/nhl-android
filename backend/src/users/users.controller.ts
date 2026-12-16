import { BadRequestException, Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UpdatePreferencesDto } from './dto/update-preferences.dto';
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

  @Delete('me')
  deleteAccount(@Req() req: any) {
    return this.users.deleteAccount(req.user.id);
  }

  @Patch('me/preferences')
  updatePrefs(@Req() req: any, @Body() dto: UpdatePreferencesDto) {
    return this.users.updatePreferences(req.user.id, dto);
  }

  @Get('favorites/teams')
  listTeams(@Req() req: any) {
    return this.users.listFavoriteTeams(req.user.id);
  }

  @Patch('favorites/teams/:abbrev')
  addTeam(@Req() req: any, @Param('abbrev') abbrevParam: string) {
    const abbrev = String(abbrevParam).trim().toUpperCase();
    if (!/^[A-Z]{2,4}$/.test(abbrev)) throw new BadRequestException('invalid team abbreviation');
    return this.users.addFavoriteTeam(req.user.id, abbrev);
  }

  @Patch('favorites/games/:gameId')
  addGame(@Req() req: any, @Param('gameId', ParseIntPipe) gameId: number) {
    if (gameId <= 0) throw new BadRequestException('invalid game id');
    return this.users.addFavoriteGame(req.user.id, gameId);
  }

  @Get('favorites/games')
  listGames(@Req() req: any) {
    return this.users.listFavoriteGames(req.user.id);
  }
}
