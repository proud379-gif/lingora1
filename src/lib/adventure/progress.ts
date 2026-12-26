"use client";

export interface LanguageAdventureProgress {
  xp: number;
  completedStageIds: string[];
  highestUnlockedStageIndex: number;
  lastPlayedAt: string | null;
}

export type AdventureStoreState = Record<string, LanguageAdventureProgress>;

const STORE_PREFIX = "lingora_adventure_progress_v1_";
const ACTIVE_LANG_PREFIX = "lingora_adventure_active_lang_v1_";

export function defaultLanguageProgress(): LanguageAdventureProgress {
  return {
    xp: 0,
    completedStageIds: [],
    highestUnlockedStageIndex: 0,
    lastPlayedAt: null,
  };
}

export function loadAdventureState(userKey = "guest"): AdventureStoreState {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(`${STORE_PREFIX}${userKey}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as AdventureStoreState) : {};
  } catch {
    return {};
  }
}

export function getLanguageProgress(
  store: AdventureStoreState,
  langCode: string
): LanguageAdventureProgress {
  return store[langCode] ?? defaultLanguageProgress();
}

export function saveStageCompletionLocal(params: {
  userKey?: string;
  langCode: string;
  stageId: string;
  stageIndex: number;
  xpEarned: number;
}): AdventureStoreState {
  const userKey = params.userKey || "guest";
  const currentStore = loadAdventureState(userKey);
  const currentLang = getLanguageProgress(currentStore, params.langCode);

  const alreadyDone = currentLang.completedStageIds.includes(params.stageId);
  const completedStageIds = alreadyDone
    ? currentLang.completedStageIds
    : [...currentLang.completedStageIds, params.stageId];

  // Award full XP on first clear, generous practice bonus on replay
  const xpDelta = alreadyDone ? Math.max(5, Math.round(params.xpEarned * 0.4)) : params.xpEarned;

  const updatedLang: LanguageAdventureProgress = {
    xp: currentLang.xp + xpDelta,
    completedStageIds,
    highestUnlockedStageIndex: Math.max(
      currentLang.highestUnlockedStageIndex,
      params.stageIndex + 1
    ),
    lastPlayedAt: new Date().toISOString(),
  };

  const nextStore: AdventureStoreState = {
    ...currentStore,
    [params.langCode]: updatedLang,
  };

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(`${STORE_PREFIX}${userKey}`, JSON.stringify(nextStore));
    } catch {
      // Ignore storage quota issues safely
    }
  }

  return nextStore;
}

export function getSavedAdventureLangCode(
  userKey = "guest",
  fallback = "th"
): string {
  if (typeof window === "undefined") return fallback;
  try {
    return window.localStorage.getItem(`${ACTIVE_LANG_PREFIX}${userKey}`) || fallback;
  } catch {
    return fallback;
  }
}

export function setSavedAdventureLangCode(userKey = "guest", langCode: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${ACTIVE_LANG_PREFIX}${userKey}`, langCode);
  } catch {
    // Ignore storage errors
  }
}
