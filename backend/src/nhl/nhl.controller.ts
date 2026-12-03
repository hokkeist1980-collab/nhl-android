import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { NhlService } from './nhl.service';

@ApiTags('nhl')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('nhl')
export class NhlController {
  constructor(private nhl: NhlService) {}

  @Get('schedule')
  schedule(@Query('date') date: string) {
    return this.nhl.getSchedule(date);
  }

  @Get('game/:id')
  game(@Param('id') id: string) {
    return this.nhl.getGame(Number(id));
  }
}
