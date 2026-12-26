import type { WorldCountryTrack, WorldModule } from "./types";
import { WORLD_EN_TRACK } from "./countries/en";
import { WORLD_JA_TRACK } from "./countries/ja";
import { WORLD_KO_TRACK } from "./countries/ko";
import { WORLD_ZH_TRACK } from "./countries/zh";
import { WORLD_FR_TRACK } from "./countries/fr";
import { WORLD_ES_TRACK } from "./countries/es";
import { WORLD_DE_TRACK } from "./countries/de";
import { WORLD_TH_TRACK } from "./countries/th";

/**
 * Extensible registry of World Map Advanced Language tracks.
 * To add a new country/language in the future, create a module under
 * `src/lib/world-map/countries/<code>.ts` and register it in this array.
 */
export const WORLD_COUNTRY_TRACKS: WorldCountryTrack[] = [
  WORLD_EN_TRACK,
  WORLD_FR_TRACK,
  WORLD_ES_TRACK,
  WORLD_DE_TRACK,
  WORLD_ZH_TRACK,
  WORLD_JA_TRACK,
  WORLD_KO_TRACK,
  WORLD_TH_TRACK,
];

const COUNTRY_CODE_ALIASES: Record<string, string> = {
  // Language track codes (canonical)
  en: "en",
  ja: "ja",
  ko: "ko",
  zh: "zh",
  fr: "fr",
  es: "es",
  de: "de",
  th: "th",
  // Unambiguous ISO-2 country aliases mapped strictly to their own track
  us: "en",
  uk: "en",
  gb: "en",
  jp: "ja",
  kr: "ko",
  cn: "zh",
};

export function resolveCanonicalCountryCode(code: string): string | null {
  const normalized = (code || "").trim().toLowerCase();
  return COUNTRY_CODE_ALIASES[normalized] ?? null;
}

export function getWorldCountryTrack(code: string): WorldCountryTrack | null {
  const canonical = resolveCanonicalCountryCode(code);
  if (!canonical) return null;
  return WORLD_COUNTRY_TRACKS.find((c) => c.code === canonical) || null;
}

export function getWorldModule(
  countryCode: string,
  moduleId: string
): { track: WorldCountryTrack; module: WorldModule } | null {
  const track = getWorldCountryTrack(countryCode);
  if (!track) return null;
  const mod = track.modules.find((m) => m.id === moduleId);
  if (!mod) return null;
  return { track, module: mod };
}

export function getCountrySummaries() {
  return WORLD_COUNTRY_TRACKS.map((track) => ({
    code: track.code,
    countryNameEn: track.countryNameEn,
    countryNameTh: track.countryNameTh,
    cityHub: track.cityHub,
    flag: track.flag,
    speechLocale: track.speechLocale,
    cefrRange: track.cefrRange,
    taglineTh: track.taglineTh,
    taglineEn: track.taglineEn,
    culturalNoteTh: track.culturalNoteTh,
    themeColor: track.themeColor,
    mapCoords: track.mapCoords,
    regionLabel: track.regionLabel,
    totalModules: track.modules.length,
    totalXpPossible: track.modules.reduce((s, m) => s + m.xpReward, 0),
    missions: track.missions,
  }));
}
