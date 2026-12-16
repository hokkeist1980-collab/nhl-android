import type { Lang } from "../i18n";

export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function dayLabel(date: Date, lang: Lang): string {
  const locale = lang === "ru" ? "ru-RU" : "en-US";
  return new Intl.DateTimeFormat(locale, { weekday: "short" })
    .format(date)
    .replace(".", "")
    .toUpperCase();
}

export function dateLabel(date: Date, lang: Lang): string {
  const locale = lang === "ru" ? "ru-RU" : "en-US";
  return new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit" }).format(date);
}

export function fullDate(date: Date, lang: Lang): string {
  const locale = lang === "ru" ? "ru-RU" : "en-US";
  const formatted = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    weekday: "long",
  }).format(date);
  if (lang === "ru" && formatted.length > 0) {
    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
  }
  return formatted;
}

export function formatMoscowTime(iso: string | undefined, lang: Lang, fallback?: string): string {
  if (!iso) return fallback ?? (lang === "ru" ? "Время уточняется" : "Time TBD");
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return fallback ?? (lang === "ru" ? "Время уточняется" : "Time TBD");
  const locale = lang === "ru" ? "ru-RU" : "en-US";
  const time = new Intl.DateTimeFormat(locale, {
    timeZone: "Europe/Moscow",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
  return `${time}${lang === "ru" ? " МСК" : " MSK"}`;
}

export function moscowTimeForGame(game: { startTimeUTC?: string }, lang: Lang): string {
  return formatMoscowTime(game.startTimeUTC, lang);
}

export function formatGameState(state: string | undefined, lang: Lang): string {
  const s = (state || "").toUpperCase();
  if (s === "LIVE" || s === "CRIT") return lang === "ru" ? "В игре" : "Live";
  if (s === "FINAL" || s === "OFF") return lang === "ru" ? "Матч окончен" : "Final";
  if (s === "PRE" || s === "FUT") return lang === "ru" ? "Ещё не начался" : "Not started";
  return lang === "ru" ? "Статус неизвестен" : "Unknown status";
}

export function formatPeriodLabel(
  periodNum: number | undefined,
  inIntermission: boolean,
  timeRemaining: string,
  lang: Lang,
): string {
  const tr = timeRemaining ? ` ${timeRemaining}` : "";
  if (inIntermission) {
    if (periodNum === 1 || periodNum === 2 || periodNum === 3) {
      return lang === "ru" ? `Перерыв после ${periodNum}-го периода` : `${periodNum}${periodNum === 1 ? "st" : periodNum === 2 ? "nd" : periodNum === 3 ? "rd" : "th"} intermission`;
    }
    return lang === "ru" ? "Перерыв" : "Intermission";
  }
  if (periodNum === 1 || periodNum === 2 || periodNum === 3) {
    return lang === "ru" ? `${periodNum}-й период${tr}` : `${periodNum}${periodNum === 1 ? "st" : periodNum === 2 ? "nd" : periodNum === 3 ? "rd" : "th"} period${tr}`;
  }
  return tr ? tr.trim() : lang === "ru" ? "Идёт матч" : "In progress";
}

export function formatFinalOutcome(periodType: string, lang: Lang): string {
  const t = (periodType || "").toUpperCase();
  if (t === "OT") return lang === "ru" ? "Овертайм" : "Overtime";
  if (t === "SO") return lang === "ru" ? "По буллитам" : "Shootout";
  return lang === "ru" ? "В основное время" : "Regulation";
}
