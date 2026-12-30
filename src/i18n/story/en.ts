import type { GameDetails } from "../../lib/nhl";
import { topSkater, sum } from "./shared";
import { buildLiveGameStory, buildUnknownGameStory, getGameStoryState } from "./gameState";

function goalieSummaryEn(details: GameDetails, side: "away" | "home"): string {
  const g = side === "away" ? details.awayGoalies[0] : details.homeGoalies[0];
  const team = side === "away" ? details.awayTeam.abbrev : details.homeTeam.abbrev;
  if (!g) return `${team}: no standout goalie line in the data.`;
  const pct = typeof g.savePctg === "number" ? `${(g.savePctg * 100).toFixed(1)}%` : "—";
  let decision = "";
  if (g.decision === "W") decision = ", win";
  else if (g.decision === "L") decision = ", loss";
  else if (g.decision === "O") decision = ", overtime loss";
  else if (g.decision) decision = `, ${g.decision}`;
  return `${team} goalie ${g.name}: ${g.saves}/${g.shotsAgainst} saves (${pct}), ${g.toi}${decision}.`;
}

export function buildEnStory(details: GameDetails): string[] {
  const a = details.awayTeam;
  const h = details.homeTeam;
  const aScore = a.score ?? 0;
  const hScore = h.score ?? 0;
  const state = getGameStoryState(details.gameState);
  const lines: string[] = [];
  const awayHits = sum(details.awaySkaters, "hits");
  const homeHits = sum(details.homeSkaters, "hits");
  const awayPim = sum(details.awaySkaters, "pim");
  const homePim = sum(details.homeSkaters, "pim");
  const awaySog = a.sog ?? sum(details.awaySkaters, "sog");
  const homeSog = h.sog ?? sum(details.homeSkaters, "sog");
  const topA = topSkater(details.awaySkaters);
  const topH = topSkater(details.homeSkaters);
  const totalGoals = aScore + hScore;

  if (state === "upcoming") {
    lines.push(`${a.name} (${a.abbrev}) visit ${h.name} (${h.abbrev}).`);
    const startStr = details.startTimeUTC
      ? new Date(details.startTimeUTC).toLocaleString("en-US", { timeZone: "Europe/Moscow", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hour12: false })
      : "TBD";
    lines.push(`Start (MSK): ${startStr}.`);
    lines.push(`Venue: ${details.venue ?? "to be confirmed"}.`);
    lines.push("Key questions: how quickly the visitors settle in, and whether the home side controls the early pace.");
    lines.push("Special teams and goaltending details will matter once the puck drops.");
    return lines.slice(0, 6);
  }

  if (state === "live") return buildLiveGameStory(details, "en");
  if (state === "unknown") return buildUnknownGameStory(details, "en");

  lines.push(`Final: ${a.abbrev} ${aScore}–${hScore} ${h.abbrev}.`);
  if (totalGoals >= 7) lines.push(`A high-scoring game with ${totalGoals} goals.`);
  else if (totalGoals <= 3) lines.push(`A low-scoring game with only ${totalGoals} goals.`);
  else lines.push(`The game finished with ${totalGoals} goals in total.`);
  lines.push(`Shots: ${a.abbrev} ${awaySog}, ${h.abbrev} ${homeSog}.`);
  lines.push(`Hits: ${a.abbrev} ${awayHits}, ${h.abbrev} ${homeHits}. Penalty minutes: ${a.abbrev} ${awayPim}, ${h.abbrev} ${homePim}.`);
  if (topA) lines.push(`Top ${a.abbrev} skater: ${topA.name} (${topA.goals}+${topA.assists}, ${topA.sog} shots, ${topA.toi}).`);
  if (topH) lines.push(`Top ${h.abbrev} skater: ${topH.name} (${topH.goals}+${topH.assists}, ${topH.sog} shots, ${topH.toi}).`);
  lines.push(goalieSummaryEn(details, "away"));
  lines.push(goalieSummaryEn(details, "home"));
  lines.push("The result reflected execution, discipline, and goaltending in key moments.");
  return lines.slice(0, 10);
}
