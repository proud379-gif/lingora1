"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { computeHeartsState, MAX_HEARTS, type HeartsState } from "@/lib/gamification/hearts";
import { OutOfHeartsModal } from "./OutOfHeartsModal";

interface HeartsContextValue {
  heartsState: HeartsState;
  loaded: boolean;
  lastLossAt: number;
  lastGainAt: number;
  modalOpen: boolean;
  openOutOfHeartsModal: () => void;
  closeOutOfHeartsModal: () => void;
  refreshHearts: () => Promise<HeartsState | null>;
  applyServerHearts: (next: HeartsState, options?: { heartLost?: boolean; autoOpenModal?: boolean }) => void;
  consumeHeart: () => Promise<{ ok: boolean; heartLost: boolean; state: HeartsState }>;
}

const DEFAULT_STATE = computeHeartsState(MAX_HEARTS, null);

const HeartsContext = createContext<HeartsContextValue>({
  heartsState: DEFAULT_STATE,
  loaded: false,
  lastLossAt: 0,
  lastGainAt: 0,
  modalOpen: false,
  openOutOfHeartsModal: () => {},
  closeOutOfHeartsModal: () => {},
  refreshHearts: async () => null,
  applyServerHearts: () => {},
  consumeHeart: async () => ({ ok: true, heartLost: false, state: DEFAULT_STATE }),
});

export function HeartsProvider({ children }: { children: React.ReactNode }) {
  const [heartsState, setHeartsState] = useState<HeartsState>(DEFAULT_STATE);
  const [loaded, setLoaded] = useState(false);
  const [lastLossAt, setLastLossAt] = useState(0);
  const [lastGainAt, setLastGainAt] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const refreshingRef = useRef(false);

  const applyServerHearts = useCallback(
    (next: HeartsState, options?: { heartLost?: boolean; autoOpenModal?: boolean }) => {
      setHeartsState((prev) => {
        if (next.hearts < prev.hearts || options?.heartLost) {
          setLastLossAt(Date.now());
        } else if (next.hearts > prev.hearts && loaded) {
          setLastGainAt(Date.now());
          if (prev.hearts === 0 && next.hearts > 0) {
            setModalOpen(false);
          }
        }
        return next;
      });
      setLoaded(true);
      if (options?.autoOpenModal && next.hearts <= 0) {
        setModalOpen(true);
      }
    },
    [loaded]
  );

  const refreshHearts = useCallback(async (): Promise<HeartsState | null> => {
    if (refreshingRef.current) return null;
    refreshingRef.current = true;
    try {
      const res = await fetch("/api/hearts", {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!res.ok) return null;
      const data = await res.json().catch(() => null);
      if (!data || typeof data.hearts !== "number") return null;
      const next: HeartsState = {
        hearts: data.hearts,
        maxHearts: data.maxHearts ?? MAX_HEARTS,
        heartsUpdatedAt: data.heartsUpdatedAt ?? null,
        nextHeartAt: data.nextHeartAt ?? null,
        nextHeartInSeconds: data.nextHeartInSeconds ?? 0,
        regenMinutes: data.regenMinutes ?? 10,
        isFull: Boolean(data.isFull),
        isEmpty: Boolean(data.isEmpty),
      };
      applyServerHearts(next);
      return next;
    } catch {
      return null;
    } finally {
      refreshingRef.current = false;
    }
  }, [applyServerHearts]);

  // Initial sync from server when authenticated
  useEffect(() => {
    void refreshHearts();
  }, [refreshHearts]);

  // Live 1-second countdown + automatic server sync when a heart finishes regenerating
  useEffect(() => {
    if (!loaded || heartsState.isFull || !heartsState.nextHeartAt) return;
    const id = window.setInterval(() => {
      const targetMs = Date.parse(heartsState.nextHeartAt || "");
      const remaining = Math.max(0, Math.ceil((targetMs - Date.now()) / 1000));
      setHeartsState((prev) => ({
        ...prev,
        nextHeartInSeconds: remaining,
      }));
      if (remaining <= 0) {
        void refreshHearts();
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [loaded, heartsState.isFull, heartsState.nextHeartAt, refreshHearts]);

  const consumeHeart = useCallback(async () => {
    try {
      const res = await fetch("/api/hearts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ action: "consume" }),
      });
      if (!res.ok) {
        const fallback = await refreshHearts();
        return {
          ok: false,
          heartLost: false,
          state: fallback || heartsState,
        };
      }
      const data = await res.json();
      const next: HeartsState = {
        hearts: data.hearts,
        maxHearts: data.maxHearts ?? MAX_HEARTS,
        heartsUpdatedAt: data.heartsUpdatedAt ?? null,
        nextHeartAt: data.nextHeartAt ?? null,
        nextHeartInSeconds: data.nextHeartInSeconds ?? 0,
        regenMinutes: data.regenMinutes ?? 10,
        isFull: Boolean(data.isFull),
        isEmpty: Boolean(data.isEmpty),
      };
      applyServerHearts(next, {
        heartLost: Boolean(data.heartLost),
        autoOpenModal: next.hearts <= 0,
      });
      return {
        ok: true,
        heartLost: Boolean(data.heartLost),
        state: next,
      };
    } catch {
      return { ok: false, heartLost: false, state: heartsState };
    }
  }, [applyServerHearts, heartsState, refreshHearts]);

  return (
    <HeartsContext.Provider
      value={{
        heartsState,
        loaded,
        lastLossAt,
        lastGainAt,
        modalOpen,
        openOutOfHeartsModal: () => setModalOpen(true),
        closeOutOfHeartsModal: () => setModalOpen(false),
        refreshHearts,
        applyServerHearts,
        consumeHeart,
      }}
    >
      {children}
      <OutOfHeartsModal
        open={modalOpen}
        state={heartsState}
        onClose={() => setModalOpen(false)}
      />
    </HeartsContext.Provider>
  );
}

export function useHearts() {
  return useContext(HeartsContext);
}
