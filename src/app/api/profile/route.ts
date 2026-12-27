import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser, mapSqliteProfile } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";

export const dynamic = "force-dynamic";

function normalizeAvatarInput(val: string | null | undefined): string | null | undefined {
  if (val === undefined) return undefined;
  if (val === null) return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  if (/^data:image\//i.test(trimmed)) {
    return trimmed.replace(/\s+/g, "");
  }
  return trimmed;
}

function isSafeAvatarUrl(val: string | null | undefined): boolean {
  if (val === undefined || val === null || val === "") return true;
  if (/^https?:\/\/\S+$/i.test(val) && val.length <= 2000) return true;
  if (
    /^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(val) &&
    val.length <= 500000
  ) {
    return true;
  }
  return false;
}

const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, "ชื่อต้องมีอย่างน้อย 2 ตัวอักษร").max(80).optional(),
  avatarUrl: z
    .string()
    .max(520000, "ขนาดรูปภาพใหญ่เกินกำหนด กรุณาเลือกรูปที่เล็กลง")
    .nullable()
    .optional()
    .transform((v) => normalizeAvatarInput(v))
    .refine((v) => isSafeAvatarUrl(v), {
      message: "รองรับเฉพาะลิงก์รูป https:// หรือไฟล์ JPG, JPEG, PNG, WEBP ที่ย่อขนาดแล้วเท่านั้น",
    }),
  preferredInterfaceLanguage: z.string().min(2).max(10).optional(),
  activeLanguageId: z.string().min(1).optional(),
  activeCefrLevel: z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]).optional(),
  dailyGoalMinutes: z.number().int().min(5).max(120).optional(),
  privacyPublicProfile: z.boolean().optional(),
  privacyShowOnLeaderboard: z.boolean().optional(),
  privacyAllowFriendRequests: z.boolean().optional(),
});

export async function GET() {
  try {
    const user = await requireUser();
    const db = getDb();

    const languages = db.prepare(`SELECT * FROM languages WHERE is_active = 1 ORDER BY sort_order`).all();
    const activeLanguage = user.active_language_id
      ? db.prepare(`SELECT * FROM languages WHERE id = ?`).get(user.active_language_id)
      : null;

    const achievements = db
      .prepare(
        `SELECT a.*, ua.unlocked_at
         FROM achievements a
         LEFT JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = ?
         ORDER BY ua.unlocked_at DESC, a.threshold ASC`
      )
      .all(user.id);

    const history = db
      .prepare(
        `SELECT p.*, l.title, l.category, l.level_code, lg.name as language_name
         FROM user_progress p
         JOIN lessons l ON l.id = p.lesson_id
         JOIN languages lg ON lg.id = l.language_id
         WHERE p.user_id = ?
         ORDER BY p.updated_at DESC
         LIMIT 20`
      )
      .all(user.id);

    const languageStats = db
      .prepare(
        `SELECT lg.id, lg.name, lg.native_name, COUNT(p.id) as completed_lessons
         FROM languages lg
         LEFT JOIN lessons l ON l.language_id = lg.id
         LEFT JOIN user_progress p ON p.lesson_id = l.id AND p.user_id = ? AND p.status = 'completed'
         WHERE lg.is_active = 1
         GROUP BY lg.id
         ORDER BY lg.sort_order`
      )
      .all(user.id);

    return NextResponse.json(
      {
        user,
        activeLanguage,
        languages,
        achievements,
        history,
        languageStats,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to load profile." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }

    const db = getDb();
    const d = parsed.data;

    const avatarProvided = d.avatarUrl !== undefined;
    const normalizedAvatar =
      d.avatarUrl === "" || d.avatarUrl === null ? null : d.avatarUrl;

    db.prepare(
      `UPDATE profiles
       SET full_name = COALESCE(?, full_name),
           avatar_url = CASE WHEN ? = 1 THEN ? ELSE avatar_url END,
           preferred_interface_language = COALESCE(?, preferred_interface_language),
           active_language_id = COALESCE(?, active_language_id),
           active_cefr_level = COALESCE(?, active_cefr_level),
           daily_goal_minutes = COALESCE(?, daily_goal_minutes),
           privacy_public_profile = COALESCE(?, privacy_public_profile),
           privacy_show_on_leaderboard = COALESCE(?, privacy_show_on_leaderboard),
           privacy_allow_friend_requests = COALESCE(?, privacy_allow_friend_requests),
           updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      d.fullName ?? null,
      avatarProvided ? 1 : 0,
      normalizedAvatar ?? null,
      d.preferredInterfaceLanguage ?? null,
      d.activeLanguageId ?? null,
      d.activeCefrLevel ?? null,
      d.dailyGoalMinutes ?? null,
      d.privacyPublicProfile === undefined ? null : d.privacyPublicProfile ? 1 : 0,
      d.privacyShowOnLeaderboard === undefined ? null : d.privacyShowOnLeaderboard ? 1 : 0,
      d.privacyAllowFriendRequests === undefined ? null : d.privacyAllowFriendRequests ? 1 : 0,
      user.id
    );

    const updated = db.prepare(`SELECT * FROM profiles WHERE id = ?`).get(user.id) as Record<string, unknown>;
    return NextResponse.json(
      { user: mapSqliteProfile(updated) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "กรุณาเข้าสู่ระบบใหม่อีกครั้งก่อนแก้ไขโปรไฟล์" }, { status: 401 });
    }
    return NextResponse.json({ error: "บันทึกข้อมูลโปรไฟล์ไม่สำเร็จ กรุณาลองอีกครั้ง" }, { status: 500 });
  }
}
