import type { GameDetails } from "../../lib/nhl";
import type { Lang } from "../index";
import { buildRuStory } from "./ru";
import { buildEnStory } from "./en";

export function buildGameStory(details: GameDetails, lang: Lang): string[] {
  return lang === "ru" ? buildRuStory(details) : buildEnStory(details);
}
