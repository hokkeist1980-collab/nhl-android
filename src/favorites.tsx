import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { storageGet, storageSet } from "./lib/storage";

export const FAVORITE_TEAMS_STORAGE_KEY = "nhl_favorite_teams";
export const FAVORITE_GAMES_STORAGE_KEY = "nhl_favorite_games";

type FavoritesContextValue = {
  favoriteTeams: Set<string>;
  favoriteGames: Set<number>;
  toggleTeam: (abbrev: string) => void;
  toggleGame: (gameId: number) => void;
};

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

function parseStringArray(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.filter((item): item is string => typeof item === "string" && item.length > 0);
  } catch {
    return [];
  }
}

function parseNumberArray(raw: string | null): number[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.filter((item): item is number => typeof item === "number" && Number.isFinite(item));
  } catch {
    return [];
  }
}

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const [teams, setTeams] = useState<string[]>([]);
  const [games, setGames] = useState<number[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [rawTeams, rawGames] = await Promise.all([
          storageGet(FAVORITE_TEAMS_STORAGE_KEY),
          storageGet(FAVORITE_GAMES_STORAGE_KEY),
        ]);
        if (!alive) return;
        setTeams(Array.from(new Set(parseStringArray(rawTeams).map((code) => code.toUpperCase()))));
        setGames(Array.from(new Set(parseNumberArray(rawGames))));
      } catch {
        // ignore, start with empty favorites
      } finally {
        if (alive) setReady(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const toggleTeam = useCallback((abbrev: string) => {
    const code = abbrev.trim().toUpperCase();
    if (!code) return;
    setTeams((prev) => {
      const next = prev.includes(code) ? prev.filter((item) => item !== code) : [code, ...prev];
      void storageSet(FAVORITE_TEAMS_STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const toggleGame = useCallback((gameId: number) => {
    if (!Number.isFinite(gameId)) return;
    setGames((prev) => {
      const next = prev.includes(gameId) ? prev.filter((item) => item !== gameId) : [gameId, ...prev];
      void storageSet(FAVORITE_GAMES_STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const favoriteTeams = useMemo(() => new Set(teams), [teams]);
  const favoriteGames = useMemo(() => new Set(games), [games]);

  const value = useMemo(
    () => ({ favoriteTeams, favoriteGames, toggleTeam, toggleGame }),
    [favoriteTeams, favoriteGames, toggleTeam, toggleGame],
  );

  if (!ready) return null;

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error("useFavorites must be used within FavoritesProvider");
  return ctx;
}
