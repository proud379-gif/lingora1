import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";

export interface AdminActivityLogRow {
  id: string;
  admin_user_id: string;
  admin_name: string | null;
  admin_email: string | null;
  action: string;
  target_user_id: string | null;
  target_name: string | null;
  target_email: string | null;
  entity_id: string | null;
  summary: string;
  details_json: string;
  created_at: string;
}

export function recordAdminActivityLog(
  db: DatabaseSync,
  params: {
    adminUserId: string;
    action: string;
    targetUserId?: string | null;
    entityId?: string | null;
    summary: string;
    details?: Record<string, unknown>;
  }
): string {
  const id = crypto.randomUUID();
  db.prepare(
    `INSERT INTO admin_activity_logs (
       id, admin_user_id, action, target_user_id, entity_id, summary, details_json
     ) VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    params.adminUserId,
    params.action,
    params.targetUserId ?? null,
    params.entityId ?? null,
    params.summary,
    JSON.stringify(params.details || {})
  );
  return id;
}

export function listAdminActivityLogs(
  db: DatabaseSync,
  options?: { limit?: number; targetUserId?: string | null }
): AdminActivityLogRow[] {
  const limit = Math.min(200, Math.max(1, options?.limit ?? 80));
  if (options?.targetUserId) {
    return db
      .prepare(
        `SELECT l.*,
                a.full_name as admin_name, a.email as admin_email,
                t.full_name as target_name, t.email as target_email
         FROM admin_activity_logs l
         LEFT JOIN profiles a ON a.id = l.admin_user_id
         LEFT JOIN profiles t ON t.id = l.target_user_id
         WHERE l.target_user_id = ?
         ORDER BY datetime(l.created_at) DESC, l.rowid DESC
         LIMIT ?`
      )
      .all(options.targetUserId, limit) as unknown as AdminActivityLogRow[];
  }

  return db
    .prepare(
      `SELECT l.*,
              a.full_name as admin_name, a.email as admin_email,
              t.full_name as target_name, t.email as target_email
       FROM admin_activity_logs l
       LEFT JOIN profiles a ON a.id = l.admin_user_id
       LEFT JOIN profiles t ON t.id = l.target_user_id
       ORDER BY datetime(l.created_at) DESC, l.rowid DESC
       LIMIT ?`
    )
    .all(limit) as unknown as AdminActivityLogRow[];
}
