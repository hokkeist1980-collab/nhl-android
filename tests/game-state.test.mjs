import test from "node:test";
import assert from "node:assert/strict";
import { buildLiveGameStory, buildUnknownGameStory, getGameStoryState } from "../src/i18n/story/gameState.ts";

const details = {
  id: 1, gameDate: "2026-12-30", startTimeUTC: "2026-12-30T17:00:00Z", gameState: "LIVE",
  awayTeam: { id: 1, abbrev: "AAA", name: "Away", score: 2, sog: 18 },
  homeTeam: { id: 2, abbrev: "BBB", name: "Home", score: 1, sog: 14 },
  awaySkaters: [{ playerId: 1, name: "A", position: "C", goals: 1, assists: 0, points: 1, sog: 3, hits: 4, pim: 2, toi: "10:00" }],
  homeSkaters: [{ playerId: 2, name: "B", position: "C", goals: 1, assists: 0, points: 1, sog: 2, hits: 3, pim: 0, toi: "10:00" }],
  awayGoalies: [], homeGoalies: [], periodDescriptor: { number: 2, periodType: "REG" },
  clock: { timeRemaining: "08:31", inIntermission: false },
};

test("maps NHL states without treating live/unknown as final", () => {
  for (const [input, expected] of [["FUT","upcoming"],["PRE","upcoming"],["LIVE","live"],["CRIT","live"],["FINAL","finished"],["OFF","finished"]]) {
    assert.equal(getGameStoryState(input), expected);
  }
  assert.equal(getGameStoryState(" live "), "live");
  assert.equal(getGameStoryState(undefined), "unknown");
  assert.equal(getGameStoryState("PAUSED"), "unknown");
});

test("Russian LIVE narrative uses current, interim wording", () => {
  const story = buildLiveGameStory(details, "ru").join(" ");
  assert.match(story, /Матч продолжается/);
  assert.match(story, /Текущий счёт: AAA 2:1 BBB/);
  assert.match(story, /промежуточными/);
  assert.doesNotMatch(story, /Финальный счёт|Матч окончен|Итоговый результат/);
});

test("English LIVE narrative uses current, interim wording", () => {
  const story = buildLiveGameStory(details, "en").join(" ");
  assert.match(story, /game is in progress/i);
  assert.match(story, /Current score: AAA 2–1 BBB/);
  assert.match(story, /interim statistics/i);
  assert.doesNotMatch(story, /Final:/i);
});

test("missing score is not invented as zero", () => {
  const noScore = { ...details, awayTeam: { ...details.awayTeam, score: undefined }, homeTeam: { ...details.homeTeam, score: undefined } };
  assert.match(buildLiveGameStory(noScore, "ru").join(" "), /Текущий счёт пока недоступен/);
});

test("unknown status has cautious non-final copy", () => {
  assert.match(buildUnknownGameStory(details, "ru").join(" "), /нельзя считать финальным результатом/);
});
