import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import type { AdventureStoreState } from "@/lib/adventure/progress";
import { getAdventureTrack } from "@/lib/adventure/paths";

export interface FullProgressSnapshot {
  sourceUserId: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  onboardingCompleted: boolean;
  preferredInterfaceLanguage: string;
  activeLanguageId: string;
  learningLanguages: string[];
  activeCefrLevel: string;
  dailyGoalMinutes: number;
  learningGoals: string[];
  totalXp: number;
  weeklyXp: number;
  currentStreak: number;
  longestStreak: number;
  lastActivityDate: string | null;
  hearts: number;
  heartsUpdatedAt: string | null;
  activeFrame: string;
  activeFrameImage?: string | null;
  activeTheme: string;
  activeMedal: string;
  aiProfileFrames?: Array<{
    id: string;
    prompt: string;
    style: string;
    title: string;
    imageDataUrl: string;
    provider: string;
    usageMonth: string;
  }>;
  completedLessonIds: string[];
  adventureProgress: AdventureStoreState;
  worldMapProgress: Array<{
    countryCode: string;
    moduleId: string;
    moduleType: string;
    difficulty: string;
    score: number;
    maxScore: number;
    accuracyPct: number;
    attempts: number;
    xpEarned: number;
  }>;
  worldMedals: Array<{ countryCode: string; medalTier: string }>;
  grammarProgress: Array<{
    topicId: string;
    languageCode: string;
    levelCode: string;
    score: number;
    maxScore: number;
    accuracyPct: number;
    attempts: number;
    xpEarned: number;
  }>;
  grammarBookmarks: Array<{ topicId: string; languageCode: string }>;
  unlockedAchievementSlugs: string[];
}

export function buildUserProgressSnapshot(
  db: DatabaseSync,
  userId: string
): FullProgressSnapshot | null {
  const row = db
    .prepare(`SELECT * FROM profiles WHERE id = ?`)
    .get(userId) as Record<string, unknown> | undefined;
  if (!row) return null;

  let learningLanguages: string[] = ["lang-en"];
  try {
    const parsed = JSON.parse(String(row.learning_languages || '["lang-en"]'));
    if (Array.isArray(parsed) && parsed.length > 0) learningLanguages = parsed.map(String);
  } catch {
    // Keep default
  }

  let learningGoals: string[] = ["conversation"];
  try {
    const parsed = JSON.parse(String(row.learning_goals || '["conversation"]'));
    if (Array.isArray(parsed) && parsed.length > 0) learningGoals = parsed.map(String);
  } catch {
    // Keep default
  }

  const completedLessonRows = db
    .prepare(`SELECT lesson_id FROM user_progress WHERE user_id = ? AND status = 'completed'`)
    .all(userId) as Array<{ lesson_id: string }>;

  const advRows = db
    .prepare(
      `SELECT language_code, stage_id, xp_earned, completed_at
       FROM user_adventure_progress
       WHERE user_id = ?
       ORDER BY completed_at ASC`
    )
    .all(userId) as Array<{
    language_code: string;
    stage_id: string;
    xp_earned: number;
    completed_at: string;
  }>;

  const adventureProgress: AdventureStoreState = {};
  for (const r of advRows) {
    const code = r.language_code.toLowerCase();
    if (!adventureProgress[code]) {
      adventureProgress[code] = {
        xp: 0,
        completedStageIds: [],
        highestUnlockedStageIndex: 0,
        lastPlayedAt: null,
      };
    }
    adventureProgress[code].xp += Number(r.xp_earned || 0);
    if (!adventureProgress[code].completedStageIds.includes(r.stage_id)) {
      adventureProgress[code].completedStageIds.push(r.stage_id);
      adventureProgress[code].highestUnlockedStageIndex =
        adventureProgress[code].completedStageIds.length;
    }
    adventureProgress[code].lastPlayedAt = r.completed_at;
  }

  const worldMapRows = db
    .prepare(
      `SELECT country_code, module_id, module_type, difficulty, score, max_score, accuracy_pct, attempts, xp_earned
       FROM world_map_progress WHERE user_id = ?`
    )
    .all(userId) as Array<Record<string, unknown>>;

  const worldMedalRows = db
    .prepare(`SELECT country_code, medal_tier FROM world_map_medals WHERE user_id = ?`)
    .all(userId) as Array<{ country_code: string; medal_tier: string }>;

  const grammarProgressRows = db
    .prepare(
      `SELECT topic_id, language_code, level_code, score, max_score, accuracy_pct, attempts, xp_earned
       FROM grammar_progress WHERE user_id = ?`
    )
    .all(userId) as Array<Record<string, unknown>>;

  const grammarBookmarkRows = db
    .prepare(`SELECT topic_id, language_code FROM grammar_bookmarks WHERE user_id = ?`)
    .all(userId) as Array<{ topic_id: string; language_code: string }>;

  const achRows = db
    .prepare(
      `SELECT a.slug
       FROM user_achievements ua
       JOIN achievements a ON a.id = ua.achievement_id
       WHERE ua.user_id = ?`
    )
    .all(userId) as Array<{ slug: string }>;

  const aiFrameRows = db
    .prepare(
      `SELECT id, prompt, style, title, image_data_url, provider, usage_month
       FROM ai_profile_frames
       WHERE user_id = ?
       ORDER BY datetime(created_at) DESC
       LIMIT 8`
    )
    .all(userId) as Array<Record<string, unknown>>;

  return {
    sourceUserId: String(row.id),
    email: String(row.email),
    fullName: String(row.full_name || "Lingora Learner"),
    avatarUrl: row.avatar_url ? String(row.avatar_url) : null,
    onboardingCompleted: Boolean(row.onboarding_completed),
    preferredInterfaceLanguage: String(row.preferred_interface_language || "en"),
    activeLanguageId: row.active_language_id ? String(row.active_language_id) : "lang-en",
    learningLanguages,
    activeCefrLevel: String(row.active_cefr_level || "A1"),
    dailyGoalMinutes: Number(row.daily_goal_minutes || 15),
    learningGoals,
    totalXp: Number(row.total_xp || 0),
    weeklyXp: Number(row.weekly_xp || 0),
    currentStreak: Number(row.current_streak || 0),
    longestStreak: Number(row.longest_streak || 0),
    lastActivityDate: row.last_activity_date ? String(row.last_activity_date) : null,
    hearts: row.hearts === null || row.hearts === undefined ? 5 : Number(row.hearts),
    heartsUpdatedAt: row.hearts_updated_at ? String(row.hearts_updated_at) : null,
    activeFrame: row.active_frame ? String(row.active_frame) : "none",
    activeFrameImage: row.active_frame_image ? String(row.active_frame_image) : null,
    activeTheme: row.active_theme ? String(row.active_theme) : "default",
    activeMedal: row.active_medal ? String(row.active_medal) : "none",
    aiProfileFrames: aiFrameRows
      .filter((f) => String(f.image_data_url || "").length <= 450_000)
      .map((f) => ({
        id: String(f.id),
        prompt: String(f.prompt),
        style: String(f.style),
        title: String(f.title),
        imageDataUrl: String(f.image_data_url),
        provider: String(f.provider || "lingora-studio-png"),
        usageMonth: String(f.usage_month || new Date().toISOString().slice(0, 7)),
      })),
    completedLessonIds: completedLessonRows.map((r) => r.lesson_id),
    adventureProgress,
    worldMapProgress: worldMapRows.map((r) => ({
      countryCode: String(r.country_code),
      moduleId: String(r.module_id),
      moduleType: String(r.module_type),
      difficulty: String(r.difficulty),
      score: Number(r.score || 0),
      maxScore: Number(r.max_score || 100),
      accuracyPct: Number(r.accuracy_pct || 0),
      attempts: Number(r.attempts || 1),
      xpEarned: Number(r.xp_earned || 0),
    })),
    worldMedals: worldMedalRows.map((r) => ({
      countryCode: r.country_code,
      medalTier: r.medal_tier,
    })),
    grammarProgress: grammarProgressRows.map((r) => ({
      topicId: String(r.topic_id),
      languageCode: String(r.language_code),
      levelCode: String(r.level_code),
      score: Number(r.score || 0),
      maxScore: Number(r.max_score || 0),
      accuracyPct: Number(r.accuracy_pct || 0),
      attempts: Number(r.attempts || 1),
      xpEarned: Number(r.xp_earned || 0),
    })),
    grammarBookmarks: grammarBookmarkRows.map((r) => ({
      topicId: r.topic_id,
      languageCode: r.language_code,
    })),
    unlockedAchievementSlugs: achRows.map((a) => a.slug),
  };
}

// Firestore REST value decoder so server can read users/{uid} safely using user's verified ID token
function decodeFirestoreValue(val: Record<string, unknown> | undefined): unknown {
  if (!val || typeof val !== "object") return undefined;
  if ("nullValue" in val) return null;
  if ("booleanValue" in val) return Boolean(val.booleanValue);
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("stringValue" in val) return String(val.stringValue);
  if ("timestampValue" in val) return String(val.timestampValue);
  if ("arrayValue" in val) {
    const arr = val.arrayValue as { values?: Array<Record<string, unknown>> } | undefined;
    return Array.isArray(arr?.values)
      ? arr.values.map((item) => decodeFirestoreValue(item))
      : [];
  }
  if ("mapValue" in val) {
    const map = val.mapValue as { fields?: Record<string, Record<string, unknown>> } | undefined;
    const out: Record<string, unknown> = {};
    if (map?.fields) {
      for (const [k, v] of Object.entries(map.fields)) {
        out[k] = decodeFirestoreValue(v);
      }
    }
    return out;
  }
  return undefined;
}

/**
 * Reads the authenticated user's cloud backup directly from Firestore REST API
 * using their verified Firebase ID token (respecting Firestore Security Rules).
 * Never throws or blocks login if offline/unavailable.
 */
export async function fetchUserCloudBackupFromFirestore(
  uid: string,
  idToken: string
): Promise<Partial<FullProgressSnapshot> | null> {
  const projectId =
    process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId || !uid || !idToken) return null;

  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      projectId
    )}/databases/(default)/documents/users/${encodeURIComponent(uid)}`;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${idToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return null;

    const docJson = (await res.json()) as {
      fields?: Record<string, Record<string, unknown>>;
    };
    if (!docJson.fields) return null;

    const decoded: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(docJson.fields)) {
      decoded[k] = decodeFirestoreValue(v);
    }

    let snapshotObj: Partial<FullProgressSnapshot> | null = null;
    if (typeof decoded.cloudSnapshotJson === "string" && decoded.cloudSnapshotJson) {
      try {
        snapshotObj = JSON.parse(decoded.cloudSnapshotJson) as Partial<FullProgressSnapshot>;
      } catch {
        snapshotObj = null;
      }
    }

    return {
      fullName:
        snapshotObj?.fullName ||
        (typeof decoded.displayName === "string" ? decoded.displayName : undefined),
      avatarUrl:
        snapshotObj?.avatarUrl ??
        (typeof decoded.photoURL === "string" ? decoded.photoURL : null),
      onboardingCompleted: Boolean(
        snapshotObj?.onboardingCompleted ?? decoded.onboardingCompleted
      ),
      preferredInterfaceLanguage:
        snapshotObj?.preferredInterfaceLanguage ||
        (typeof decoded.preferredInterfaceLanguage === "string"
          ? decoded.preferredInterfaceLanguage
          : undefined),
      activeLanguageId:
        snapshotObj?.activeLanguageId ||
        (typeof decoded.activeLanguageId === "string" ? decoded.activeLanguageId : undefined),
      learningLanguages: Array.isArray(snapshotObj?.learningLanguages)
        ? snapshotObj.learningLanguages.map(String)
        : Array.isArray(decoded.learningLanguages)
        ? decoded.learningLanguages.map(String)
        : undefined,
      activeCefrLevel:
        snapshotObj?.activeCefrLevel ||
        (typeof decoded.activeCefrLevel === "string" ? decoded.activeCefrLevel : undefined),
      dailyGoalMinutes:
        snapshotObj?.dailyGoalMinutes ??
        (typeof decoded.dailyGoalMinutes === "number" ? decoded.dailyGoalMinutes : undefined),
      totalXp: Math.max(
        Number(snapshotObj?.totalXp || 0),
        Number(decoded.totalXp || 0)
      ),
      weeklyXp: Math.max(
        Number(snapshotObj?.weeklyXp || 0),
        Number(decoded.weeklyXp || 0)
      ),
      currentStreak: Math.max(
        Number(snapshotObj?.currentStreak || 0),
        Number(decoded.currentStreak || 0)
      ),
      longestStreak: Math.max(
        Number(snapshotObj?.longestStreak || 0),
        Number(decoded.longestStreak || 0)
      ),
      lastActivityDate:
        snapshotObj?.lastActivityDate ??
        (typeof decoded.lastActivityDate === "string" ? decoded.lastActivityDate : null),
      hearts: snapshotObj?.hearts,
      heartsUpdatedAt: snapshotObj?.heartsUpdatedAt,
      activeFrame: snapshotObj?.activeFrame,
      activeFrameImage: snapshotObj?.activeFrameImage,
      activeTheme: snapshotObj?.activeTheme,
      activeMedal: snapshotObj?.activeMedal,
      aiProfileFrames: Array.isArray(snapshotObj?.aiProfileFrames)
        ? snapshotObj.aiProfileFrames
        : [],
      completedLessonIds: Array.isArray(snapshotObj?.completedLessonIds)
        ? snapshotObj.completedLessonIds.map(String)
        : Array.isArray(decoded.completedLessonIds)
        ? decoded.completedLessonIds.map(String)
        : [],
      adventureProgress:
        (snapshotObj?.adventureProgress as AdventureStoreState) ||
        (decoded.adventureProgress as AdventureStoreState) ||
        {},
      worldMapProgress: Array.isArray(snapshotObj?.worldMapProgress)
        ? snapshotObj.worldMapProgress
        : [],
      worldMedals: Array.isArray(snapshotObj?.worldMedals)
        ? snapshotObj.worldMedals
        : [],
      grammarProgress: Array.isArray(snapshotObj?.grammarProgress)
        ? snapshotObj.grammarProgress
        : [],
      grammarBookmarks: Array.isArray(snapshotObj?.grammarBookmarks)
        ? snapshotObj.grammarBookmarks
        : [],
      unlockedAchievementSlugs: Array.isArray(snapshotObj?.unlockedAchievementSlugs)
        ? snapshotObj.unlockedAchievementSlugs.map(String)
        : [],
    };
  } catch {
    return null;
  }
}

/**
 * Merges a Firestore cloud backup non-destructively into SQLite for `userId`.
 * Only promotes missing/higher progress — never lowers XP or overwrites local progress.
 */
export function restoreCloudBackupIntoSqlite(
  db: DatabaseSync,
  userId: string,
  backup: Partial<FullProgressSnapshot> | null
): void {
  if (!backup) return;

  const row = db
    .prepare(`SELECT * FROM profiles WHERE id = ?`)
    .get(userId) as Record<string, unknown> | undefined;
  if (!row) return;

  const curXp = Number(row.total_xp || 0);
  const nextXp = Math.max(curXp, Number(backup.totalXp || 0));
  const nextWeeklyXp = Math.max(Number(row.weekly_xp || 0), Number(backup.weeklyXp || 0));
  const nextStreak = Math.max(Number(row.current_streak || 0), Number(backup.currentStreak || 0));
  const nextLongest = Math.max(Number(row.longest_streak || 0), Number(backup.longestStreak || 0));
  const nextOnboarding =
    Boolean(row.onboarding_completed) || Boolean(backup.onboardingCompleted) ? 1 : 0;

  let mergedLangs: string[] = [];
  try {
    const curLangs = JSON.parse(String(row.learning_languages || "[]"));
    if (Array.isArray(curLangs)) mergedLangs = curLangs.map(String);
  } catch {
    mergedLangs = [];
  }
  if (Array.isArray(backup.learningLanguages)) {
    mergedLangs = Array.from(new Set([...mergedLangs, ...backup.learningLanguages]));
  }
  if (mergedLangs.length === 0) mergedLangs = ["lang-en"];

  const nextActiveLang =
    row.active_language_id && String(row.active_language_id) !== "lang-en"
      ? String(row.active_language_id)
      : backup.activeLanguageId || (row.active_language_id ? String(row.active_language_id) : "lang-en");

  const nextCefr =
    row.active_cefr_level && String(row.active_cefr_level) !== "A1"
      ? String(row.active_cefr_level)
      : backup.activeCefrLevel || String(row.active_cefr_level || "A1");

  const nextAvatar =
    row.avatar_url && String(row.avatar_url).trim().length > 0
      ? String(row.avatar_url)
      : backup.avatarUrl || null;

  const nextName =
    row.full_name &&
    String(row.full_name).trim().length > 0 &&
    String(row.full_name) !== "Lingora Learner"
      ? String(row.full_name)
      : backup.fullName || String(row.full_name || "Lingora Learner");

  db.exec("BEGIN TRANSACTION");
  try {
    db.prepare(
      `UPDATE profiles
       SET full_name = ?,
           avatar_url = COALESCE(avatar_url, ?),
           onboarding_completed = MAX(onboarding_completed, ?),
           preferred_interface_language = CASE WHEN onboarding_completed = 0 AND ? IS NOT NULL THEN ? ELSE preferred_interface_language END,
           active_language_id = ?,
           learning_languages = ?,
           active_cefr_level = ?,
           daily_goal_minutes = CASE WHEN onboarding_completed = 0 AND ? IS NOT NULL THEN ? ELSE daily_goal_minutes END,
           total_xp = ?,
           weekly_xp = ?,
           current_streak = ?,
           longest_streak = ?,
           last_activity_date = COALESCE(last_activity_date, ?),
           active_frame = CASE WHEN active_frame = 'none' AND ? IS NOT NULL THEN ? ELSE active_frame END,
           active_frame_image = CASE WHEN active_frame_image IS NULL AND ? IS NOT NULL THEN ? ELSE active_frame_image END,
           active_theme = CASE WHEN active_theme = 'default' AND ? IS NOT NULL THEN ? ELSE active_theme END,
           active_medal = CASE WHEN active_medal = 'none' AND ? IS NOT NULL THEN ? ELSE active_medal END,
           updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      nextName,
      nextAvatar,
      nextOnboarding,
      backup.preferredInterfaceLanguage ?? null,
      backup.preferredInterfaceLanguage ?? null,
      nextActiveLang,
      JSON.stringify(mergedLangs),
      nextCefr,
      backup.dailyGoalMinutes ?? null,
      backup.dailyGoalMinutes ?? null,
      nextXp,
      nextWeeklyXp,
      nextStreak,
      nextLongest,
      backup.lastActivityDate ?? null,
      backup.activeFrame ?? null,
      backup.activeFrame ?? null,
      backup.activeFrameImage ?? null,
      backup.activeFrameImage ?? null,
      backup.activeTheme ?? null,
      backup.activeTheme ?? null,
      backup.activeMedal ?? null,
      backup.activeMedal ?? null,
      userId
    );

    if (Array.isArray(backup.aiProfileFrames)) {
      const insertFrame = db.prepare(
        `INSERT OR IGNORE INTO ai_profile_frames (
           id, user_id, prompt, style, title, image_data_url, provider, usage_month
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const f of backup.aiProfileFrames) {
        if (f.id && f.imageDataUrl && f.imageDataUrl.startsWith("data:image/png;base64,")) {
          insertFrame.run(
            f.id,
            userId,
            f.prompt || "Custom AI Frame",
            f.style || "Neon",
            f.title || "AI Frame",
            f.imageDataUrl,
            f.provider || "lingora-studio-png",
            f.usageMonth || new Date().toISOString().slice(0, 7)
          );
        }
      }
    }

    // Restore completed CEFR lessons if missing locally
    if (Array.isArray(backup.completedLessonIds)) {
      const insertLessonProg = db.prepare(
        `INSERT OR IGNORE INTO user_progress (id, user_id, lesson_id, status, score, max_score, accuracy_pct, attempts, completed_at)
         VALUES (?, ?, ?, 'completed', 50, 50, 100, 1, datetime('now'))`
      );
      const validLessonCheck = db.prepare(`SELECT id FROM lessons WHERE id = ?`);
      for (const lid of backup.completedLessonIds) {
        if (validLessonCheck.get(lid)) {
          insertLessonProg.run(crypto.randomUUID(), userId, lid);
        }
      }
    }

    // Restore Adventure stage completions
    if (backup.adventureProgress && typeof backup.adventureProgress === "object") {
      const insertAdv = db.prepare(
        `INSERT OR IGNORE INTO user_adventure_progress (id, user_id, language_code, stage_id, xp_earned, accuracy_pct)
         VALUES (?, ?, ?, ?, ?, 100)`
      );
      for (const [langCode, prog] of Object.entries(backup.adventureProgress)) {
        if (!prog || !Array.isArray(prog.completedStageIds)) continue;
        const track = getAdventureTrack(langCode);
        const stageXpMap = new Map<string, number>();
        track.units.forEach((u) =>
          u.stages.forEach((s) => stageXpMap.set(s.id, s.xpReward || 20))
        );
        for (const sid of prog.completedStageIds) {
          insertAdv.run(
            crypto.randomUUID(),
            userId,
            langCode.toLowerCase(),
            sid,
            stageXpMap.get(sid) ?? 20
          );
        }
      }
    }

    // Restore World Map progress & medals
    if (Array.isArray(backup.worldMapProgress)) {
      const insertWm = db.prepare(
        `INSERT OR IGNORE INTO world_map_progress (
           id, user_id, country_code, module_id, module_type, difficulty, score, max_score, accuracy_pct, attempts, xp_earned
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const wm of backup.worldMapProgress) {
        if (wm.countryCode && wm.moduleId) {
          insertWm.run(
            crypto.randomUUID(),
            userId,
            wm.countryCode,
            wm.moduleId,
            wm.moduleType || "vocabulary",
            wm.difficulty || "intermediate",
            wm.score || 0,
            wm.maxScore || 100,
            wm.accuracyPct || 0,
            wm.attempts || 1,
            wm.xpEarned || 0
          );
        }
      }
    }

    if (Array.isArray(backup.worldMedals)) {
      const insertWmMedal = db.prepare(
        `INSERT OR IGNORE INTO world_map_medals (id, user_id, country_code, medal_tier)
         VALUES (?, ?, ?, ?)`
      );
      for (const m of backup.worldMedals) {
        if (m.countryCode && m.medalTier) {
          insertWmMedal.run(crypto.randomUUID(), userId, m.countryCode, m.medalTier);
        }
      }
    }

    // Restore Grammar progress & bookmarks
    if (Array.isArray(backup.grammarProgress)) {
      const insertGr = db.prepare(
        `INSERT OR IGNORE INTO grammar_progress (
           id, user_id, topic_id, language_code, level_code, score, max_score, accuracy_pct, attempts, xp_earned
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const gp of backup.grammarProgress) {
        if (gp.topicId && gp.languageCode) {
          insertGr.run(
            crypto.randomUUID(),
            userId,
            gp.topicId,
            gp.languageCode,
            gp.levelCode || "A1",
            gp.score || 0,
            gp.maxScore || 3,
            gp.accuracyPct || 100,
            gp.attempts || 1,
            gp.xpEarned || 15
          );
        }
      }
    }

    if (Array.isArray(backup.grammarBookmarks)) {
      const insertBm = db.prepare(
        `INSERT OR IGNORE INTO grammar_bookmarks (id, user_id, topic_id, language_code)
         VALUES (?, ?, ?, ?)`
      );
      for (const bm of backup.grammarBookmarks) {
        if (bm.topicId && bm.languageCode) {
          insertBm.run(crypto.randomUUID(), userId, bm.topicId, bm.languageCode);
        }
      }
    }

    // Restore Achievements by slug
    if (Array.isArray(backup.unlockedAchievementSlugs)) {
      const findAch = db.prepare(`SELECT id FROM achievements WHERE slug = ?`);
      const insertAch = db.prepare(
        `INSERT OR IGNORE INTO user_achievements (id, user_id, achievement_id) VALUES (?, ?, ?)`
      );
      for (const slug of backup.unlockedAchievementSlugs) {
        const found = findAch.get(slug) as { id: string } | undefined;
        if (found) {
          insertAch.run(crypto.randomUUID(), userId, found.id);
        }
      }
    }

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

/**
 * Safely checkpoints WAL and retains up to 5 rolling backups in `<dbDir>/backups/`.
 */
export function createPreMigrationBackup(db: DatabaseSync, dbPath: string): string | null {
  try {
    if (!fs.existsSync(dbPath)) return null;
    const stats = fs.statSync(dbPath);
    if (stats.size === 0) return null;

    db.exec(`PRAGMA wal_checkpoint(TRUNCATE);`);

    const backupDir = path.join(path.dirname(dbPath), "backups");
    fs.mkdirSync(backupDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const dest = path.join(backupDir, `auto-${stamp}.db`);
    fs.copyFileSync(dbPath, dest);

    // Keep at most the 5 most recent auto-* backups to prevent unbounded disk growth
    const files = fs
      .readdirSync(backupDir)
      .filter((f) => f.startsWith("auto-") && f.endsWith(".db"))
      .sort()
      .reverse();
    for (const stale of files.slice(5)) {
      try {
        fs.unlinkSync(path.join(backupDir, stale));
      } catch {
        // Ignore cleanup failure
      }
    }
    return dest;
  } catch {
    return null;
  }
}
