import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { storageGet, storageSet } from "../lib/storage";
import { ru } from "./ru";
import { en } from "./en";

export type Lang = "ru" | "en";
export type TranslationKey = keyof typeof ru;

export const DEFAULT_LANG: Lang = "ru";
export const LANG_STORAGE_KEY = "nhl_language";

type I18nContextValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
  plural: (n: number, forms: { one: string; few?: string; many?: string; other?: string }) => string;
  ready: boolean;
};

const I18nContext = createContext<I18nContextValue | null>(null);

const dictionaries: Record<Lang, Record<TranslationKey, string>> = {
  ru: ru as unknown as Record<TranslationKey, string>,
  en,
};

function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, key) => {
    const v = params[key];
    return v === undefined || v === null ? match : String(v);
  });
}

export function plural(lang: Lang, n: number, forms: { one: string; few?: string; many?: string; other?: string }): string {
  if (lang !== "ru") {
    return n === 1 && forms.one ? forms.one : forms.other ?? forms.one ?? "";
  }
  const mod10 = n % 10;
  const mod100 = n % 100;
  let cat: "one" | "few" | "many" | "other";
  if (mod10 === 1 && mod100 !== 11) cat = "one";
  else if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) cat = "few";
  else if (mod10 === 0 || (mod10 >= 5 && mod10 <= 9) || (mod100 >= 11 && mod100 <= 14)) cat = "many";
  else cat = "other";
  if (cat === "one") return forms.one;
  if (cat === "few") return forms.few ?? forms.many ?? forms.other ?? forms.one;
  if (cat === "many") return forms.many ?? forms.other ?? forms.one;
  return forms.other ?? forms.many ?? forms.few ?? forms.one;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(DEFAULT_LANG);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const saved = await storageGet(LANG_STORAGE_KEY);
        if (alive && (saved === "ru" || saved === "en")) {
          setLangState(saved);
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

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    void storageSet(LANG_STORAGE_KEY, next).catch(() => {});
  }, []);

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) => {
      const dict = dictionaries[lang] ?? dictionaries[DEFAULT_LANG];
      const template = dict[key] ?? dictionaries[DEFAULT_LANG][key] ?? key;
      return interpolate(template, params);
    },
    [lang],
  );

  const pluralFn = useCallback(
    (n: number, forms: { one: string; few?: string; many?: string; other?: string }) => plural(lang, n, forms),
    [lang],
  );

  const value = useMemo(
    () => ({ lang, setLang, t, ready, plural: pluralFn }),
    [lang, setLang, t, ready, pluralFn],
  );

  if (!ready) return null;

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within LanguageProvider");
  return ctx;
}
