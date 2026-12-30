import type { GameDetails, SkaterLine } from "../../lib/nhl";

export type GameStoryState = "upcoming" | "live" | "finished" | "unknown";

export function getGameStoryState(gameState: string | undefined): GameStoryState {
  const state = (gameState ?? "").trim().toUpperCase();
  if (state === "FUT" || state === "PRE") return "upcoming";
  if (state === "LIVE" || state === "CRIT") return "live";
  if (state === "FINAL" || state === "OFF") return "finished";
  return "unknown";
}

function sum(lines: SkaterLine[], key: "hits" | "pim"): number {
  return lines.reduce((total, player) => total + (Number(player[key]) || 0), 0);
}

function currentScore(details: GameDetails, language: "ru" | "en"): string {
  const away = details.awayTeam;
  const home = details.homeTeam;
  if (typeof away.score !== "number" || typeof home.score !== "number") {
    return language === "ru" ? "Текущий счёт пока недоступен." : "The current score is not available yet.";
  }
  return language === "ru"
    ? `Текущий счёт: ${away.abbrev} ${away.score}:${home.score} ${home.abbrev}.`
    : `Current score: ${away.abbrev} ${away.score}–${home.score} ${home.abbrev}.`;
}

export function buildLiveGameStory(details: GameDetails, language: "ru" | "en"): string[] {
  const away = details.awayTeam;
  const home = details.homeTeam;
  const awayShots = away.sog ?? details.awaySkaters.reduce((n, p) => n + p.sog, 0);
  const homeShots = home.sog ?? details.homeSkaters.reduce((n, p) => n + p.sog, 0);
  const awayHits = sum(details.awaySkaters, "hits");
  const homeHits = sum(details.homeSkaters, "hits");
  const awayPim = sum(details.awaySkaters, "pim");
  const homePim = sum(details.homeSkaters, "pim");
  const lines = language === "ru"
    ? [
        "Матч продолжается. Все приведённые показатели являются промежуточными.",
        currentScore(details, language),
        `Броски в створ: ${away.abbrev} — ${awayShots}, ${home.abbrev} — ${homeShots}.`,
        `Силовые приёмы: ${away.abbrev} — ${awayHits}, ${home.abbrev} — ${homeHits}.`,
        `Штрафное время: ${away.abbrev} — ${awayPim} мин., ${home.abbrev} — ${homePim} мин.`,
      ]
    : [
        "The game is in progress. All figures below are interim statistics.",
        currentScore(details, language),
        `Shots on goal: ${away.abbrev} — ${awayShots}, ${home.abbrev} — ${homeShots}.`,
        `Hits: ${away.abbrev} — ${awayHits}, ${home.abbrev} — ${homeHits}.`,
        `Penalty minutes: ${away.abbrev} — ${awayPim}, ${home.abbrev} — ${homePim}.`,
      ];

  const period = details.periodDescriptor?.number;
  const remaining = details.clock?.timeRemaining;
  if (typeof period === "number" && details.clock?.inIntermission) {
    lines.push(language === "ru" ? `Перерыв после ${period}-го периода.` : `Intermission after period ${period}.`);
  } else if (typeof period === "number" && remaining) {
    lines.push(language === "ru" ? `Идёт ${period}-й период, на часах ${remaining}.` : `Period ${period}, ${remaining} remaining.`);
  }
  return lines;
}

export function buildUnknownGameStory(details: GameDetails, language: "ru" | "en"): string[] {
  return [
    language === "ru"
      ? "Статус матча пока не распознан. Эти данные нельзя считать финальным результатом."
      : "The game status is not recognized yet. These figures must not be treated as a final result.",
    currentScore(details, language),
  ];
}
