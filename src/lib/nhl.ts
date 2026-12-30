import { fetchJson } from "./http";

export type TeamSide = {
  id: number;
  abbrev: string;
  name: string;
  score?: number;
  sog?: number;
  logo?: string;
  faceoffWinningPctg?: number;
  powerPlayConversion?: string;
  pim?: number;
  hits?: number;
  blocks?: number;
};

export type Game = {
  id: number;
  gameDate: string;
  startTimeUTC: string;
  gameState: string;
  gameScheduleState?: string;
  venue?: string;
  awayTeam: TeamSide;
  homeTeam: TeamSide;
  periodDescriptor?: { number?: number; periodType?: string };
  clock?: { timeRemaining?: string; inIntermission?: boolean };
  gameOutcome?: { lastPeriodType?: string };
};

export type SkaterLine = {
  playerId: number;
  name: string;
  position: string;
  goals: number;
  assists: number;
  points: number;
  sog: number;
  hits: number;
  pim: number;
  toi: string;
};

export type GoalieLine = {
  playerId: number;
  name: string;
  saves: number;
  shotsAgainst: number;
  savePctg?: number;
  toi: string;
  decision?: string;
};

export type GameDetails = {
  id: number;
  gameDate: string;
  startTimeUTC: string;
  gameState: string;
  venue?: string;
  awayTeam: TeamSide;
  homeTeam: TeamSide;
  awaySkaters: SkaterLine[];
  homeSkaters: SkaterLine[];
  awayGoalies: GoalieLine[];
  homeGoalies: GoalieLine[];
  periodDescriptor?: { number?: number; periodType?: string };
  clock?: { timeRemaining?: string; inIntermission?: boolean };
};

export type NhlRequestOptions = { signal?: AbortSignal };

const BASE = "https://api-web.nhle.com/v1";
const NHL_TIMEOUT_MS = 15000;

async function nhlFetchJson<T>(url: string, options: NhlRequestOptions = {}): Promise<T> {
  return fetchJson<T>(
    url,
    {
      headers: {
        Accept: "application/json; charset=utf-8",
        "Accept-Charset": "utf-8",
      },
    },
    { timeoutMs: NHL_TIMEOUT_MS, signal: options.signal },
  );
}

function mapTeam(t: any): TeamSide {
  return {
    id: t?.id,
    abbrev: t?.abbrev ?? "",
    name: t?.name?.default ?? t?.commonName?.default ?? t?.abbrev ?? "Команда",
    score: t?.score,
    sog: t?.sog,
    logo: t?.logo,
    faceoffWinningPctg: t?.faceoffWinningPctg,
    powerPlayConversion: t?.powerPlayConversion,
    pim: t?.pim,
    hits: t?.hits,
    blocks: t?.blocks,
  };
}

export async function getGamesByDate(date: string, options: NhlRequestOptions = {}): Promise<Game[]> {
  const data = await nhlFetchJson<any>(`${BASE}/score/${date}`, options);
  const games = Array.isArray(data?.games) ? data.games : [];
  return games.map((g: any) => ({
    id: g.id,
    gameDate: g.gameDate ?? date,
    startTimeUTC: g.startTimeUTC,
    gameState: g.gameState,
    gameScheduleState: g.gameScheduleState,
    venue: g?.venue?.default,
    awayTeam: mapTeam(g.awayTeam),
    homeTeam: mapTeam(g.homeTeam),
    periodDescriptor: g?.periodDescriptor,
    clock: g?.clock,
    gameOutcome: g?.gameOutcome,
  }));
}

function mapSkater(p: any): SkaterLine {
  return {
    playerId: p.playerId,
    name: p?.name?.default ?? "",
    position: p.position ?? "",
    goals: p.goals ?? 0,
    assists: p.assists ?? 0,
    points: p.points ?? 0,
    sog: p.sog ?? 0,
    hits: p.hits ?? 0,
    pim: p.pim ?? 0,
    toi: p.toi ?? "0:00",
  };
}

function mapGoalie(p: any): GoalieLine {
  return {
    playerId: p.playerId,
    name: p?.name?.default ?? "",
    saves: p.saves ?? 0,
    shotsAgainst: p.shotsAgainst ?? 0,
    savePctg: p.savePctg,
    toi: p.toi ?? "0:00",
    decision: p.decision,
  };
}

export type StandingRow = {
  abbrev: string;
  name: string;
  leagueRank: number;
  conferenceRank: number;
  divisionRank: number;
  conferenceName: string;
  divisionName: string;
  gamesPlayed: number;
  wins: number;
  losses: number;
  otLosses: number;
  points: number;
  pointPctg: number;
  goalDifferential: number;
  streakCode?: string;
  streakCount?: number;
};

function num(value: any, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export async function getStandings(options: NhlRequestOptions = {}): Promise<StandingRow[]> {
  const data = await nhlFetchJson<any>(`${BASE}/standings/now`, options);
  const rows = Array.isArray(data?.standings) ? data.standings : [];
  const mapped: StandingRow[] = rows.map((s: any) => ({
    abbrev: String(s?.teamAbbrev?.default ?? s?.teamAbbrev ?? "").toUpperCase(),
    name: String(s?.teamName?.default ?? s?.teamCommonName?.default ?? s?.teamAbbrev?.default ?? ""),
    leagueRank: num(s?.leagueSequence),
    conferenceRank: num(s?.conferenceSequence),
    divisionRank: num(s?.divisionSequence),
    conferenceName: String(s?.conferenceName ?? ""),
    divisionName: String(s?.divisionName ?? ""),
    gamesPlayed: num(s?.gamesPlayed),
    wins: num(s?.wins),
    losses: num(s?.losses),
    otLosses: num(s?.otLosses),
    points: num(s?.points),
    pointPctg: num(s?.pointPctg),
    goalDifferential: num(s?.goalDifferential),
    streakCode: typeof s?.streakCode === "string" ? s.streakCode : undefined,
    streakCount: typeof s?.streakCount === "number" ? s.streakCount : undefined,
  }));
  return mapped.sort(
    (a, b) =>
      (a.leagueRank || Number.MAX_SAFE_INTEGER) - (b.leagueRank || Number.MAX_SAFE_INTEGER) ||
      b.points - a.points ||
      a.abbrev.localeCompare(b.abbrev),
  );
}

export async function getGameDetails(gameId: number, options: NhlRequestOptions = {}): Promise<GameDetails> {
  const d = await nhlFetchJson<any>(`${BASE}/gamecenter/${gameId}/boxscore`, options);
  const awayStats = d?.playerByGameStats?.awayTeam ?? {};
  const homeStats = d?.playerByGameStats?.homeTeam ?? {};
  return {
    id: d.id,
    gameDate: d.gameDate,
    startTimeUTC: d.startTimeUTC,
    gameState: d.gameState,
    venue: d?.venue?.default,
    periodDescriptor: d?.periodDescriptor,
    clock: d?.clock,
    awayTeam: mapTeam(d.awayTeam),
    homeTeam: mapTeam(d.homeTeam),
    awaySkaters: (awayStats.forwards ?? []).concat(awayStats.defense ?? []).map(mapSkater),
    homeSkaters: (homeStats.forwards ?? []).concat(homeStats.defense ?? []).map(mapSkater),
    awayGoalies: (awayStats.goalies ?? []).map(mapGoalie),
    homeGoalies: (homeStats.goalies ?? []).map(mapGoalie),
  };
}
