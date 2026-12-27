export const MAX_HEARTS = 5;
export const HEART_REGEN_MINUTES = 10;
export const HEART_REGEN_MS = HEART_REGEN_MINUTES * 60 * 1000;

export interface HeartsState {
  hearts: number;
  maxHearts: number;
  heartsUpdatedAt: string | null;
  nextHeartAt: string | null;
  nextHeartInSeconds: number;
  regenMinutes: number;
  isFull: boolean;
  isEmpty: boolean;
}

export function computeHeartsState(
  rawHearts: number | null | undefined,
  rawUpdatedAt: string | null | undefined,
  nowMs = Date.now()
): HeartsState {
  const safeHearts =
    rawHearts === null || rawHearts === undefined || Number.isNaN(Number(rawHearts))
      ? MAX_HEARTS
      : Math.max(0, Math.min(MAX_HEARTS, Math.floor(Number(rawHearts))));

  if (safeHearts >= MAX_HEARTS) {
    return {
      hearts: MAX_HEARTS,
      maxHearts: MAX_HEARTS,
      heartsUpdatedAt: null,
      nextHeartAt: null,
      nextHeartInSeconds: 0,
      regenMinutes: HEART_REGEN_MINUTES,
      isFull: true,
      isEmpty: false,
    };
  }

  const parsedMs = rawUpdatedAt ? Date.parse(rawUpdatedAt) : NaN;
  const baseMs = Number.isFinite(parsedMs) ? parsedMs : nowMs;
  const elapsedMs = Math.max(0, nowMs - baseMs);
  const gained = Math.floor(elapsedMs / HEART_REGEN_MS);
  const nextHearts = Math.min(MAX_HEARTS, safeHearts + gained);

  if (nextHearts >= MAX_HEARTS) {
    return {
      hearts: MAX_HEARTS,
      maxHearts: MAX_HEARTS,
      heartsUpdatedAt: null,
      nextHeartAt: null,
      nextHeartInSeconds: 0,
      regenMinutes: HEART_REGEN_MINUTES,
      isFull: true,
      isEmpty: false,
    };
  }

  const advancedBaseMs = baseMs + gained * HEART_REGEN_MS;
  const nextHeartAtMs = advancedBaseMs + HEART_REGEN_MS;
  const remainingSec = Math.max(1, Math.ceil((nextHeartAtMs - nowMs) / 1000));

  return {
    hearts: nextHearts,
    maxHearts: MAX_HEARTS,
    heartsUpdatedAt: new Date(advancedBaseMs).toISOString(),
    nextHeartAt: new Date(nextHeartAtMs).toISOString(),
    nextHeartInSeconds: remainingSec,
    regenMinutes: HEART_REGEN_MINUTES,
    isFull: false,
    isEmpty: nextHearts <= 0,
  };
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
