import { ApiError } from "../lib/api";
import type { Lang } from "./index";

export function localizeError(error: unknown, lang: Lang, context: "login" | "register" | "session" | "game"): string {
  return lang === "ru" ? "Произошла ошибка" : "An error occurred";
}
