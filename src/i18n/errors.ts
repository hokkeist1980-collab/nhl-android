import { ApiError } from "../lib/api";
import type { Lang } from "./index";

export function localizeError(
  error: unknown,
  lang: Lang,
  context: "login" | "register" | "session" | "game" | "standings",
): string {
  const ru = lang === "ru";

  if (context === "standings") {
    const msg = error instanceof Error ? error.message : "";
    if (msg.includes("Timeout") || msg.includes("timeout") || msg.toLowerCase().includes("network") || msg.toLowerCase().includes("fetch")) {
      return ru
        ? "Не удалось загрузить данные NHL. Проверьте подключение к интернету."
        : "Could not load NHL data. Check your internet connection.";
    }
    if (msg.includes("HTTP 429") || msg.includes("HTTP 5")) {
      return ru ? "Сервис NHL временно недоступен. Попробуйте позже." : "The NHL service is temporarily unavailable. Try again later.";
    }
    return ru ? "Не удалось загрузить турнирную таблицу. Попробуйте ещё раз." : "Could not load the standings. Try again.";
  }

  if (context === "game") {
    const msg = error instanceof Error ? error.message : "";
    if (msg.includes("Timeout") || msg.includes("timeout") || msg.toLowerCase().includes("network") || msg.toLowerCase().includes("fetch")) {
      return ru
        ? "Не удалось загрузить данные NHL. Проверьте подключение к интернету."
        : "Could not load NHL data. Check your internet connection.";
    }
    if (msg.includes("HTTP 404")) {
      return ru ? "Матч не найден." : "Game not found.";
    }
    if (msg.includes("HTTP 429") || msg.includes("HTTP 5") || msg.includes("HTTP 502") || msg.includes("HTTP 503")) {
      return ru ? "Сервис NHL временно недоступен. Попробуйте позже." : "The NHL service is temporarily unavailable. Try again later.";
    }
    return ru ? "Не удалось загрузить матч. Попробуйте ещё раз." : "Could not load the game. Try again.";
  }

  if (error instanceof ApiError) {
    if (context === "login" && error.status === 401) {
      return ru ? "Неверный email или пароль." : "Invalid email or password.";
    }
    if (context === "register") {
      if (error.status === 400 && error.message === "Email already registered") {
        return ru ? "Этот email уже зарегистрирован." : "This email is already registered.";
      }
      if (error.status === 400) {
        return ru ? "Проверьте введённые данные." : "Check the entered data.";
      }
    }
    if (context === "session" && (error.status === 401 || error.status === 403)) {
      return ru ? "Сессия истекла. Войдите снова." : "Session expired. Please sign in again.";
    }
    if (error.status === 429) {
      return ru ? "Слишком много попыток. Попробуйте позже." : "Too many attempts. Try again later.";
    }
    if (error.status >= 500) {
      return ru ? "Сервер временно недоступен. Попробуйте позже." : "Server is temporarily unavailable. Try again later.";
    }
  }

  const msg = error instanceof Error ? error.message : "";
  if (msg.includes("Timeout") || msg.includes("timeout") || msg.toLowerCase().includes("network") || msg.toLowerCase().includes("fetch") || msg.includes("Unable to refresh session")) {
    return ru ? "Не удалось подключиться к серверу. Проверьте подключение к интернету." : "Could not connect to the server. Check your connection.";
  }

  return ru ? "Что-то пошло не так. Попробуйте ещё раз." : "Something went wrong. Try again.";
}
