import { BadGatewayException, BadRequestException, Injectable } from '@nestjs/common';

const BASE = 'https://api-web.nhle.com/v1';
const NHL_TIMEOUT_MS = 10000;

@Injectable()
export class NhlService {
  async getSchedule(date: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new BadRequestException('date must be YYYY-MM-DD');
    return this.fetchNhl(`${BASE}/score/${date}`);
  }

  async getGame(id: number) {
    if (!Number.isFinite(id) || id <= 0) throw new BadRequestException('invalid game id');
    return this.fetchNhl(`${BASE}/gamecenter/${id}/boxscore`);
  }

  private async fetchNhl(url: string) {
    let res: Response;
    try {
      res = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(NHL_TIMEOUT_MS) });
    } catch {
      throw new BadGatewayException('NHL API is unavailable');
    }
    if (!res.ok) throw new BadGatewayException(`NHL API responded with ${res.status}`);
    return res.json();
  }
}
