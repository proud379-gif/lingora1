import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { DEFAULT_ADVENTURE_TRACKS, cloneAdventureTrack } from "@/lib/adventure/paths";
import { getMergedAdventureTracks } from "@/lib/adventure/server";
import { normalizeAndValidateTrack, recalculateTrackOrder } from "@/lib/adventure/store";
import { getDb } from "@/lib/db/sqlite";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();
    const db = getDb();
    const { tracks, customCodes } = getMergedAdventureTracks(db);

    return NextResponse.json({
      tracks,
      customCodes,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to load adventure CMS." }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const admin = await requireAdmin();
    const body = await req.json();
    const rawTrack = body?.track ?? body;
    const validated = normalizeAndValidateTrack(rawTrack);

    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const orderedTrack = recalculateTrackOrder(validated.track);
    orderedTrack.isCustomized = true;
    orderedTrack.updatedAt = new Date().toISOString();

    const db = getDb();
    db.prepare(
      `INSERT INTO adventure_curriculum (language_code, track_json, updated_by, updated_at)
       VALUES (?, ?, ?, datetime('now'))
       ON CONFLICT (language_code) DO UPDATE SET
         track_json = excluded.track_json,
         updated_by = excluded.updated_by,
         updated_at = datetime('now')`
    ).run(orderedTrack.code, JSON.stringify(orderedTrack), admin.id);

    return NextResponse.json({
      ok: true,
      track: orderedTrack,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to save adventure curriculum." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdmin();
    const body = await req.json();

    if (body?.action === "import_all" && Array.isArray(body.tracks)) {
      const db = getDb();
      const savedCodes: string[] = [];
      db.exec("BEGIN TRANSACTION");
      try {
        const stmt = db.prepare(
          `INSERT INTO adventure_curriculum (language_code, track_json, updated_by, updated_at)
           VALUES (?, ?, ?, datetime('now'))
           ON CONFLICT (language_code) DO UPDATE SET
             track_json = excluded.track_json,
             updated_by = excluded.updated_by,
             updated_at = datetime('now')`
        );
        for (const rawItem of body.tracks) {
          const check = normalizeAndValidateTrack(rawItem);
          if (!check.ok) {
            db.exec("ROLLBACK");
            return NextResponse.json({ error: check.error }, { status: 400 });
          }
          const ordered = recalculateTrackOrder(check.track);
          ordered.isCustomized = true;
          ordered.updatedAt = new Date().toISOString();
          stmt.run(ordered.code, JSON.stringify(ordered), admin.id);
          savedCodes.push(ordered.code);
        }
        db.exec("COMMIT");
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }

      const { tracks, customCodes } = getMergedAdventureTracks(db);
      return NextResponse.json({ ok: true, savedCodes, tracks, customCodes });
    }

    return PUT(
      new Request(req.url, {
        method: "PUT",
        headers: req.headers,
        body: JSON.stringify(body),
      })
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to import adventure tracks." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const languageCode = (searchParams.get("languageCode") || "").trim().toLowerCase();

    const db = getDb();
    if (!languageCode || languageCode === "all") {
      db.prepare(`DELETE FROM adventure_curriculum`).run();
      return NextResponse.json({
        ok: true,
        tracks: DEFAULT_ADVENTURE_TRACKS.map((t) => ({ ...cloneAdventureTrack(t), isCustomized: false })),
        customCodes: [],
      });
    }

    db.prepare(`DELETE FROM adventure_curriculum WHERE language_code = ?`).run(languageCode);
    const { tracks, customCodes } = getMergedAdventureTracks(db);
    const restoredTrack = tracks.find((t) => t.code === languageCode) || null;

    return NextResponse.json({
      ok: true,
      restoredTrack,
      tracks,
      customCodes,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to reset adventure curriculum." }, { status: 500 });
  }
}
