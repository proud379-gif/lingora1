import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getDb, getDbPath } from "@/lib/db/sqlite";
import {
  isFirebaseConfigured,
  isGoogleAuthEnabled,
  isStripeConfigured,
  isSupabaseConfigured,
} from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getDb();
    const langs = db.prepare("SELECT COUNT(*) as count FROM languages").get() as { count: number };
    const profiles = db.prepare("SELECT COUNT(*) as count FROM profiles").get() as {
      count: number;
    };
    const journalRow = db.prepare("PRAGMA journal_mode").get() as
      | { journal_mode?: string }
      | undefined;

    const dbPath = getDbPath();
    const dbFileBytes = fs.existsSync(dbPath) ? fs.statSync(dbPath).size : 0;
    const backupDir = path.join(path.dirname(dbPath), "backups");
    let autoBackupsCount = 0;
    try {
      if (fs.existsSync(backupDir)) {
        autoBackupsCount = fs
          .readdirSync(backupDir)
          .filter((f) => f.endsWith(".db")).length;
      }
    } catch {
      autoBackupsCount = 0;
    }

    return NextResponse.json({
      ok: true,
      driver: isSupabaseConfigured() ? "supabase" : "sqlite",
      languagesCount: langs.count,
      firebaseConfigured: isFirebaseConfigured(),
      googleAuthEnabled: isGoogleAuthEnabled(),
      stripeConfigured: isStripeConfigured(),
      persistence: {
        walMode: String(journalRow?.journal_mode || "").toLowerCase() === "wal",
        dbFileBytes,
        autoBackupsCount,
        profilesCount: profiles.count,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Database error" },
      { status: 500 }
    );
  }
}
