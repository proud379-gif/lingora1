import {
  DEFAULT_ADVENTURE_TRACKS,
  cloneAdventureTrack,
  type AdventureLanguageTrack,
  type AdventureStage,
  type AdventureUnit,
  type AdventureVocabItem,
  type UnitTheme,
} from "./paths";

const CUSTOM_TRACKS_STORAGE_KEY = "lingora_adventure_custom_tracks_v1";
const VALID_THEMES = new Set<UnitTheme>(["lime", "sky", "pink", "gold", "violet"]);

export function recalculateTrackOrder(track: AdventureLanguageTrack): AdventureLanguageTrack {
  const next = cloneAdventureTrack(track);
  let stageCounter = 1;
  next.units = next.units.map((unit, uIdx) => ({
    ...unit,
    unitNumber: uIdx + 1,
    stages: unit.stages.map((stage) => ({
      ...stage,
      stageNumber: stageCounter++,
    })),
  }));
  return next;
}

export function normalizeAndValidateTrack(
  raw: unknown,
  fallbackCode?: string
): { ok: true; track: AdventureLanguageTrack } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "ข้อมูล JSON ต้องเป็น Object ของหลักสูตรภาษา" };
  }

  const obj = raw as Record<string, unknown>;
  const code = String(obj.code || fallbackCode || "").trim().toLowerCase();
  const baseTrack =
    DEFAULT_ADVENTURE_TRACKS.find((t) => t.code === code || t.id === obj.id) || null;

  if (!code || code.length < 2 || code.length > 10) {
    return { ok: false, error: "รหัสภาษา (code) ไม่ถูกต้อง" };
  }

  if (!Array.isArray(obj.units)) {
    return { ok: false, error: "ข้อมูลหลักสูตรต้องมีอาเรย์ units" };
  }

  const units: AdventureUnit[] = [];
  let runningStage = 1;

  for (let uIdx = 0; uIdx < obj.units.length; uIdx++) {
    const rawUnit = obj.units[uIdx] as Record<string, unknown>;
    if (!rawUnit || typeof rawUnit !== "object") {
      return { ok: false, error: `Unit ลำดับที่ ${uIdx + 1} ไม่ถูกต้อง` };
    }
    const rawTheme = String(rawUnit.theme || "lime") as UnitTheme;
    const theme: UnitTheme = VALID_THEMES.has(rawTheme) ? rawTheme : "lime";
    const rawStages = Array.isArray(rawUnit.stages) ? rawUnit.stages : [];

    const stages: AdventureStage[] = [];
    for (let sIdx = 0; sIdx < rawStages.length; sIdx++) {
      const rawStage = rawStages[sIdx] as Record<string, unknown>;
      if (!rawStage || typeof rawStage !== "object") {
        return { ok: false, error: `ด่านที่ ${sIdx + 1} ใน Unit ${uIdx + 1} ไม่ถูกต้อง` };
      }

      const rawVocab = Array.isArray(rawStage.vocab) ? rawStage.vocab : [];
      const vocab: AdventureVocabItem[] = rawVocab
        .map((rv, vIdx) => {
          const v = (rv && typeof rv === "object" ? rv : {}) as Record<string, unknown>;
          const term = String(v.term || "").trim();
          const meaningTh = String(v.meaningTh || "").trim();
          const meaningEn = String(v.meaningEn || meaningTh || "").trim();
          const exampleTarget = String(v.exampleTarget || term).trim();
          const rawTokens = Array.isArray(v.tokens)
            ? v.tokens.map((tok) => String(tok).trim()).filter(Boolean)
            : [];
          const fallbackTokens = term
            .split(/\s+/)
            .map((part) => part.trim())
            .filter(Boolean);
          const tokens = rawTokens.length > 0 ? rawTokens : fallbackTokens.length > 0 ? fallbackTokens : [term];

          return {
            id: String(v.id || `adv-${code}-u${uIdx + 1}-s${sIdx + 1}-v${vIdx + 1}-${Date.now()}`),
            emoji: String(v.emoji || "✨").trim() || "✨",
            term,
            phonetic: String(v.phonetic || "").trim(),
            meaningTh,
            meaningEn,
            exampleTarget,
            exampleTh: String(v.exampleTh || meaningTh).trim(),
            exampleEn: String(v.exampleEn || meaningEn).trim(),
            tokens,
          };
        })
        .filter((item) => item.term.length > 0 && item.meaningTh.length > 0);

      const xpRewardNum = Number(rawStage.xpReward);
      const xpReward =
        Number.isFinite(xpRewardNum) && xpRewardNum >= 5 && xpRewardNum <= 500
          ? Math.round(xpRewardNum)
          : 20;

      stages.push({
        id: String(rawStage.id || `adv-${code}-custom-u${uIdx + 1}-s${sIdx + 1}-${Date.now()}`),
        stageNumber: runningStage++,
        emoji: String(rawStage.emoji || "⭐").trim() || "⭐",
        titleTh: String(rawStage.titleTh || `ด่านที่ ${sIdx + 1}`).trim(),
        titleEn: String(rawStage.titleEn || rawStage.titleTh || `Stage ${sIdx + 1}`).trim(),
        subtitleTh: String(rawStage.subtitleTh || "ฝึกคำศัพท์และฟังเสียงก่อนลุยเกม").trim(),
        xpReward,
        linkedLessonId: String(rawStage.linkedLessonId || `lesson-${code}-1`).trim(),
        vocab,
      });
    }

    units.push({
      id: String(rawUnit.id || `adv-${code}-custom-u${uIdx + 1}-${Date.now()}`),
      unitNumber: uIdx + 1,
      emoji: String(rawUnit.emoji || "📚").trim() || "📚",
      theme,
      titleTh: String(rawUnit.titleTh || `Unit ${uIdx + 1}`).trim(),
      titleEn: String(rawUnit.titleEn || rawUnit.titleTh || `Unit ${uIdx + 1}`).trim(),
      descTh: String(rawUnit.descTh || "บทเรียนและคำศัพท์สำคัญ").trim(),
      descEn: String(rawUnit.descEn || rawUnit.descTh || "Essential vocabulary and phrases.").trim(),
      stages,
    });
  }

  const normalized: AdventureLanguageTrack = {
    id: String(obj.id || baseTrack?.id || `lang-${code}`),
    code,
    flag: String(obj.flag || baseTrack?.flag || "🌍"),
    nameTh: String(obj.nameTh || baseTrack?.nameTh || code.toUpperCase()),
    nameEn: String(obj.nameEn || baseTrack?.nameEn || code.toUpperCase()),
    nativeName: String(obj.nativeName || baseTrack?.nativeName || code.toUpperCase()),
    speechLocale: String(obj.speechLocale || baseTrack?.speechLocale || "en-US"),
    accentHex: String(obj.accentHex || baseTrack?.accentHex || "#1CB0F6"),
    units,
    isCustomized: Boolean(obj.isCustomized ?? true),
    updatedAt: typeof obj.updatedAt === "string" ? obj.updatedAt : new Date().toISOString(),
  };

  return { ok: true, track: normalized };
}

export function loadCustomTracksLocal(): Record<string, AdventureLanguageTrack> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(CUSTOM_TRACKS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, AdventureLanguageTrack>)
      : {};
  } catch {
    return {};
  }
}

export function saveCustomTrackLocal(track: AdventureLanguageTrack): void {
  if (typeof window === "undefined") return;
  try {
    const current = loadCustomTracksLocal();
    current[track.code] = { ...track, isCustomized: true, updatedAt: new Date().toISOString() };
    window.localStorage.setItem(CUSTOM_TRACKS_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage quota issues safely
  }
}

export function removeCustomTrackLocal(langCode: string): void {
  if (typeof window === "undefined") return;
  try {
    const current = loadCustomTracksLocal();
    delete current[langCode.toLowerCase()];
    window.localStorage.setItem(CUSTOM_TRACKS_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage errors
  }
}

export function mergeAdventureTracks(
  primaryTracks: AdventureLanguageTrack[],
  overrideMap?: Record<string, AdventureLanguageTrack> | null
): AdventureLanguageTrack[] {
  const baseMap = new Map<string, AdventureLanguageTrack>();
  for (const d of DEFAULT_ADVENTURE_TRACKS) {
    baseMap.set(d.code, cloneAdventureTrack(d));
  }
  for (const t of primaryTracks) {
    baseMap.set(t.code, cloneAdventureTrack(t));
  }
  if (overrideMap) {
    for (const [code, custom] of Object.entries(overrideMap)) {
      if (custom && Array.isArray(custom.units)) {
        baseMap.set(code, cloneAdventureTrack(custom));
      }
    }
  }
  return Array.from(baseMap.values());
}
