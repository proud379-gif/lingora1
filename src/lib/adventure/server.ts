import type { DatabaseSync } from "node:sqlite";
import {
  DEFAULT_ADVENTURE_TRACKS,
  cloneAdventureTrack,
  type AdventureLanguageTrack,
} from "./paths";

export function getMergedAdventureTracks(db: DatabaseSync): {
  tracks: AdventureLanguageTrack[];
  customCodes: string[];
} {
  const rows = db
    .prepare(`SELECT language_code, track_json, updated_at FROM adventure_curriculum`)
    .all() as Array<{ language_code: string; track_json: string; updated_at: string }>;

  const customMap = new Map<string, AdventureLanguageTrack>();
  const customCodes: string[] = [];

  for (const row of rows) {
    try {
      const parsed = JSON.parse(row.track_json) as AdventureLanguageTrack;
      if (parsed && typeof parsed === "object" && Array.isArray(parsed.units)) {
        const code = String(row.language_code).toLowerCase();
        customCodes.push(code);
        customMap.set(code, {
          ...parsed,
          code,
          isCustomized: true,
          updatedAt: row.updated_at,
        });
      }
    } catch {
      // Ignore malformed JSON row gracefully and fall back to default
    }
  }

  const tracks: AdventureLanguageTrack[] = DEFAULT_ADVENTURE_TRACKS.map((defTrack) => {
    const custom = customMap.get(defTrack.code);
    if (custom) {
      customMap.delete(defTrack.code);
      return custom;
    }
    return {
      ...cloneAdventureTrack(defTrack),
      isCustomized: false,
    };
  });

  // Append any extra custom language tracks added by Admin beyond the 8 defaults
  for (const extra of Array.from(customMap.values())) {
    tracks.push(extra);
  }

  return { tracks, customCodes };
}
