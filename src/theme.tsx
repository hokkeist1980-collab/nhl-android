import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { storageGet, storageSet } from "./lib/storage";

export const darkColors = {
  bg: "#080D13",
  panel: "#121923",
  panel2: "#182231",
  surface: "#111A24",
  surface2: "#182431",
  line: "#263447",
  stroke: "rgba(226,238,248,0.10)",
  text: "#F2F6FA",
  muted: "#8D9BA9",
  accent: "#D83D48",
  accentSoft: "rgba(216,61,72,0.14)",
  ice: "#9CC8E8",
  gold: "#E8C88A",
  win: "#6fd08c",
  loss: "#ff7b7b",
  live: "#ffcc66",
  red: "#D83D48",
  wheelBg: "#0A1017",
  hint: "#5F6F80",
  footerText: "#718294",
  footerNote: "#506174",
  inputBorder: "rgba(226,238,248,0.2)",
  placeholder: "#6b7b8a",
  cardBg: "rgba(18,25,35,0.72)",
  cardBorder: "rgba(255,255,255,0.1)",
  heroBorder: "rgba(255,255,255,0.14)",
  heroBg: "rgba(255,255,255,0.04)",
  heroOverlay: "rgba(8,12,18,0.28)",
  heroDivider: "rgba(255,255,255,0.18)",
  heroSub: "rgba(238,244,251,0.78)",
  heroKicker: "#ffd28f",
  heroStory: "#d9e5f2",
  dateOverlay: "rgba(8,13,19,0.28)",
  dateOverlayActive: "rgba(8,13,19,0.08)",
  standingsRowAlt: "rgba(255,255,255,0.025)",
};

export type Palette = typeof darkColors;

export const lightColors: Palette = {
  bg: "#F2F6FB",
  panel: "#FFFFFF",
  panel2: "#E7EEF6",
  surface: "#FFFFFF",
  surface2: "#EAF1F8",
  line: "#CBD7E4",
  stroke: "rgba(16,32,52,0.12)",
  text: "#0E1722",
  muted: "#5C6B7C",
  accent: "#D83D48",
  accentSoft: "rgba(216,61,72,0.12)",
  ice: "#1C6E9C",
  gold: "#8A6A1F",
  win: "#1E8A4D",
  loss: "#C93A45",
  live: "#B7791F",
  red: "#D83D48",
  wheelBg: "#E4ECF5",
  hint: "#7A8998",
  footerText: "#53657A",
  footerNote: "#7A8998",
  inputBorder: "rgba(16,32,52,0.18)",
  placeholder: "#7A8998",
  cardBg: "rgba(255,255,255,0.88)",
  cardBorder: "rgba(16,32,52,0.12)",
  heroBorder: "rgba(16,32,52,0.14)",
  heroBg: "rgba(255,255,255,0.72)",
  heroOverlay: "rgba(242,246,251,0.35)",
  heroDivider: "rgba(16,32,52,0.15)",
  heroSub: "rgba(14,23,34,0.78)",
  heroKicker: "#9A5B0B",
  heroStory: "#1B2A3A",
  dateOverlay: "rgba(8,13,19,0.28)",
  dateOverlayActive: "rgba(8,13,19,0.08)",
  standingsRowAlt: "rgba(16,32,52,0.035)",
};

export const colors = darkColors;

export type ThemeMode = "dark" | "light";
export const DEFAULT_THEME: ThemeMode = "dark";
export const THEME_STORAGE_KEY = "nhl_theme";

type ThemeContextValue = {
  mode: ThemeMode;
  isDark: boolean;
  colors: Palette;
  setMode: (mode: ThemeMode) => void;
  toggle: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(DEFAULT_THEME);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const saved = await storageGet(THEME_STORAGE_KEY);
        if (alive && (saved === "dark" || saved === "light")) {
          setModeState(saved);
        }
      } catch {
        // ignore, keep default
      } finally {
        if (alive) setReady(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    void storageSet(THEME_STORAGE_KEY, next).catch(() => {});
  }, []);

  const toggle = useCallback(() => {
    setModeState((prev) => {
      const next: ThemeMode = prev === "dark" ? "light" : "dark";
      void storageSet(THEME_STORAGE_KEY, next).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      isDark: mode === "dark",
      colors: mode === "dark" ? darkColors : lightColors,
      setMode,
      toggle,
    }),
    [mode, setMode, toggle],
  );

  if (!ready) return null;

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}

export const fonts = {
  body: "NotoSans_400Regular",
  mono: "NotoSans_700Bold",
};
