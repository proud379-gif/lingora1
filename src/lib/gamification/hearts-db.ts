import type { DatabaseSync } from "node:sqlite";
import { computeHeartsState, MAX_HEARTS, type HeartsState } from "./hearts";

interface ProfileHeartRow {
  hearts: number | null;
  hearts_updated_at: string | null;
}

export function syncAndGetUserHearts(db: DatabaseSync, userId: string): HeartsState {
  const row = db
    .prepare(`SELECT hearts, hearts_updated_at FROM profiles WHERE id = ?`)
    .get(userId) as ProfileHeartRow | undefined;

  if (!row) {
    return computeHeartsState(MAX_HEARTS, null);
  }

  const state = computeHeartsState(row.hearts, row.hearts_updated_at);
  const rawHearts =
    row.hearts === null || row.hearts === undefined ? MAX_HEARTS : Number(row.hearts);
  const rawUpdated = row.hearts_updated_at ?? null;

  if (state.hearts !== rawHearts || state.heartsUpdatedAt !== rawUpdated) {
    db.prepare(
      `UPDATE profiles
       SET hearts = ?,
           hearts_updated_at = ?,
           updated_at = datetime('now')
       WHERE id = ?`
    ).run(state.hearts, state.heartsUpdatedAt, userId);
  }

  return state;
}

export function consumeUserHearts(
  db: DatabaseSync,
  userId: string,
  amount = 1
): { state: HeartsState; heartsLost: number } {
  const current = syncAndGetUserHearts(db, userId);
  const ded = Math.max(0, Math.floor(amount));
  if (ded === 0 || current.hearts <= 0) {
    return { state: current, heartsLost: 0 };
  }

  const actualLost = Math.min(current.hearts, ded);
  const nextHearts = Math.max(0, current.hearts - actualLost);
  // Start timer when dropping below MAX_HEARTS; preserve running timer if already regenerating
  const nextUpdatedAt = current.isFull
    ? new Date().toISOString()
    : current.heartsUpdatedAt || new Date().toISOString();

  db.prepare(
    `UPDATE profiles
     SET hearts = ?,
         hearts_updated_at = ?,
         updated_at = datetime('now')
     WHERE id = ?`
  ).run(nextHearts, nextUpdatedAt, userId);

  return {
    state: computeHeartsState(nextHearts, nextUpdatedAt),
    heartsLost: actualLost,
  };
}
