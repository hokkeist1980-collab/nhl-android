import { BadRequestException, Injectable } from '@nestjs/common';

const BASE = 'https://api-web.nhle.com/v1';

@Injectable()
export class NhlService {
  async getSchedule(date: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new BadRequestException('date must be YYYY-MM-DD');
    const res = await fetch(`${BASE}/score/${date}`, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new BadRequestException(`NHL API ${res.status}`);
    return res.json();
  }

  async getGame(id: number) {
    if (!Number.isFinite(id) || id <= 0) throw new BadRequestException('invalid game id');
    const res = await fetch(`${BASE}/gamecenter/${id}/boxscore`, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new BadRequestException(`NHL API ${res.status}`);
    return res.json();
  }
}
