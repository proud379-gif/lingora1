"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { I18nextProvider, useTranslation } from "react-i18next";
import {
  DEFAULT_LOCALE,
  INTERFACE_LOCALE_OPTIONS,
  UI_LANG_EXPLICIT_KEY,
  UI_LANG_STORAGE_KEY,
  type InterfaceLocale,
  type LocaleMeta,
} from "./types";
import {
  detectBrowserLocale,
  i18nInstance,
  isValidLocale,
  matchBrowserLocale,
  SUPPORTED_LOCALES,
  type TranslationKey,
} from "./index";

export {
  DEFAULT_LOCALE,
  INTERFACE_LOCALE_OPTIONS,
  SUPPORTED_LOCALES,
  detectBrowserLocale,
  isValidLocale,
  matchBrowserLocale,
  i18nInstance,
};
export type { InterfaceLocale, LocaleMeta, TranslationKey };

export type TranslationVars = Record<string, string | number | undefined>;

interface I18nContextValue {
  locale: InterfaceLocale;
  setLocale: (next: InterfaceLocale) => void;
  t: (key: TranslationKey | string, vars?: TranslationVars) => string;
  isHydrated: boolean;
}

const I18nContext = createContext<I18nContextValue>({
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
  t: (key, vars) => i18nInstance.t(key, { ...vars, lng: DEFAULT_LOCALE }),
  isHydrated: false,
});

function readCookieLocale(): InterfaceLocale | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|;\s*)lingora_ui_lang=([^;]+)/);
  const val = match ? decodeURIComponent(match[1]) : null;
  return isValidLocale(val) ? val : null;
}

function applyHtmlLang(code: InterfaceLocale) {
  if (typeof document === "undefined") return;
  const meta = INTERFACE_LOCALE_OPTIONS.find((o) => o.code === code);
  document.documentElement.lang = meta?.bcp47 || code;
  document.documentElement.setAttribute("data-lang", code);
}

function persistLocaleToBrowser(code: InterfaceLocale, explicit: boolean) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(UI_LANG_STORAGE_KEY, code);
    if (explicit) {
      window.localStorage.setItem(UI_LANG_EXPLICIT_KEY, "1");
    }
    document.cookie = `lingora_ui_lang=${encodeURIComponent(code)}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {
    // Ignore storage quota errors
  }
}

function I18nBridge({ children }: { children: React.ReactNode }) {
  const { t: i18nextT, i18n } = useTranslation();
  const [locale, setLocaleState] = useState<InterfaceLocale>(DEFAULT_LOCALE);
  const [authenticated, setAuthenticated] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  const changeLocaleImmediate = useCallback((next: InterfaceLocale) => {
    setLocaleState(next);
    applyHtmlLang(next);
    if (i18n.language !== next) {
      i18n.changeLanguage(next).catch(() => {});
    }
  }, [i18n]);

  useEffect(() => {
    let savedLocal: string | null = null;
    let explicitFlag = false;
    try {
      savedLocal = window.localStorage.getItem(UI_LANG_STORAGE_KEY);
      explicitFlag = window.localStorage.getItem(UI_LANG_EXPLICIT_KEY) === "1";
    } catch {
      savedLocal = null;
    }

    const cookieLoc = readCookieLocale();
    const storedChoice = isValidLocale(savedLocal) ? savedLocal : cookieLoc;

    // On first visit (no explicit saved preference), detect browser/device language automatically
    const initial: InterfaceLocale = storedChoice ?? detectBrowserLocale();
    changeLocaleImmediate(initial);
    persistLocaleToBrowser(initial, explicitFlag || Boolean(storedChoice));
    setIsHydrated(true);

    const controller = new AbortController();
    fetch("/api/auth/me", {
      cache: "no-store",
      credentials: "same-origin",
      signal: controller.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) {
          setAuthenticated(true);
          const serverPref = d.user.preferred_interface_language;
          // Respect explicit local choice; otherwise sync from user profile if valid
          if (!explicitFlag && !storedChoice && isValidLocale(serverPref)) {
            changeLocaleImmediate(serverPref);
            persistLocaleToBrowser(serverPref, false);
          }
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, [changeLocaleImmediate]);

  const setLocale = useCallback(
    (next: InterfaceLocale) => {
      if (!isValidLocale(next)) return;
      changeLocaleImmediate(next);
      persistLocaleToBrowser(next, true);
      if (authenticated) {
        fetch("/api/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ preferredInterfaceLanguage: next }),
        }).catch(() => {});
      }
    },
    [authenticated, changeLocaleImmediate]
  );

  const t = useCallback(
    (key: TranslationKey | string, vars?: TranslationVars): string => {
      const value = i18nextT(key, {
        ...vars,
        lng: locale,
        fallbackLng: DEFAULT_LOCALE,
      });
      if (typeof value === "string" && value.trim().length > 0 && value !== key) {
        return value;
      }
      // Always fall back to English dictionary value so empty text or raw keys never leak
      const enFallback = i18nInstance.t(key, {
        ...vars,
        lng: DEFAULT_LOCALE,
        defaultValue: key,
      });
      return typeof enFallback === "string" && enFallback.length > 0 ? enFallback : key;
    },
    [i18nextT, locale]
  );

  return (
    <I18nContext.Provider value={{ locale, setLocale, t, isHydrated }}>
      {children}
    </I18nContext.Provider>
  );
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  return (
    <I18nextProvider i18n={i18nInstance}>
      <I18nBridge>{children}</I18nBridge>
    </I18nextProvider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
