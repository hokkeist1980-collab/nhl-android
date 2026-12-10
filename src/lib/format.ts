export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function dayLabel(date: Date): string {
  return new Intl.DateTimeFormat("ru-RU", { weekday: "short" })
    .format(date)
    .replace(".", "")
    .toUpperCase();
}

export function dateLabel(date: Date): string {
  return new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "2-digit" }).format(date);
}

export function fullDate(date: Date): string {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    weekday: "long",
  }).format(date);
}

export function formatMoscowTime(iso?: string, fallback = ""): string {
  if (!iso) return fallback;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return fallback;
  return (
    new Intl.DateTimeFormat("ru-RU", {
      timeZone: "Europe/Moscow",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d) + " МСК"
  );
}

export function moscowTimeForGame(game: { startTimeUTC?: string }): string {
  return formatMoscowTime(game.startTimeUTC, "Время уточняется");
}

export function formatGameState(state?: string): string {
  const s = (state || "").toUpperCase();
  if (s === "LIVE" || s === "CRIT") return "В игре";
  if (s === "FINAL" || s === "OFF") return "Матч окончен";
  if (s === "PRE" || s === "FUT") return "Ещё не начался";
  return "Статус неизвестен";
}

export function formatGameStateShort(state?: string): string {
  return formatGameState(state);
}
