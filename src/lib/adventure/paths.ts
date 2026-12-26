export type {
  AdventureLanguageTrack,
  AdventureStage,
  AdventureUnit,
  AdventureVocabItem,
  UnitTheme,
  VocabSeedRow,
} from "./types";

import { THAI_ADVENTURE_TRACK } from "./tracks/th";
import { JAPANESE_ADVENTURE_TRACK } from "./tracks/ja";
import { KOREAN_ADVENTURE_TRACK } from "./tracks/ko";
import { ENGLISH_ADVENTURE_TRACK } from "./tracks/en";
import { SPANISH_ADVENTURE_TRACK } from "./tracks/es";
import { CHINESE_ADVENTURE_TRACK } from "./tracks/zh";
import { FRENCH_ADVENTURE_TRACK } from "./tracks/fr";
import { GERMAN_ADVENTURE_TRACK } from "./tracks/de";
import type { AdventureLanguageTrack } from "./types";

export const DEFAULT_ADVENTURE_TRACKS: AdventureLanguageTrack[] = [
  THAI_ADVENTURE_TRACK,
  JAPANESE_ADVENTURE_TRACK,
  KOREAN_ADVENTURE_TRACK,
  ENGLISH_ADVENTURE_TRACK,
  SPANISH_ADVENTURE_TRACK,
  CHINESE_ADVENTURE_TRACK,
  FRENCH_ADVENTURE_TRACK,
  GERMAN_ADVENTURE_TRACK,
];

export const ADVENTURE_TRACKS = DEFAULT_ADVENTURE_TRACKS;

export function cloneAdventureTrack(track: AdventureLanguageTrack): AdventureLanguageTrack {
  return JSON.parse(JSON.stringify(track)) as AdventureLanguageTrack;
}

export function getAdventureTrack(
  langIdOrCode: string | null | undefined,
  tracks: AdventureLanguageTrack[] = DEFAULT_ADVENTURE_TRACKS
): AdventureLanguageTrack {
  const key = (langIdOrCode || "th").toLowerCase();
  return tracks.find((t) => t.id === key || t.code === key) || tracks[0];
}
