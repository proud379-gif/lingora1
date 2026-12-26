"use client";

export interface SpeakOptions {
  lang?: string;
  rate?: number;
  pitch?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (reason?: string) => void;
}

const BCP47_MAP: Record<string, string> = {
  th: "th-TH",
  "th-th": "th-TH",
  ko: "ko-KR",
  "ko-kr": "ko-KR",
  ja: "ja-JP",
  "ja-jp": "ja-JP",
  zh: "zh-CN",
  "zh-cn": "zh-CN",
  "zh-hans": "zh-CN",
  "zh-tw": "zh-TW",
  "zh-hant": "zh-TW",
  en: "en-US",
  "en-us": "en-US",
  "en-gb": "en-GB",
  fr: "fr-FR",
  "fr-fr": "fr-FR",
  es: "es-ES",
  "es-es": "es-ES",
  de: "de-DE",
  "de-de": "de-DE",
};

export function normalizeSpeechLocale(raw?: string | null): string {
  if (!raw) return "en-US";
  const cleaned = raw.trim().replace(/_/g, "-").toLowerCase();
  if (BCP47_MAP[cleaned]) return BCP47_MAP[cleaned];
  const base = cleaned.split("-")[0];
  return BCP47_MAP[base] || raw.trim() || "en-US";
}

function splitSpeechChunks(text: string, maxLen = 170): string[] {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLen) return normalized ? [normalized] : [];
  const rawParts = normalized.split(/(?<=[.!?。！？；;,\n])\s*/);
  const chunks: string[] = [];
  let buf = "";

  for (const part of rawParts) {
    if (!part) continue;
    if ((buf ? `${buf} ${part}` : part).length <= maxLen) {
      buf = buf ? `${buf} ${part}` : part;
    } else {
      if (buf) chunks.push(buf);
      if (part.length <= maxLen) {
        buf = part;
      } else {
        for (let i = 0; i < part.length; i += maxLen) {
          chunks.push(part.slice(i, i + maxLen));
        }
        buf = "";
      }
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

// Track active playback session globally so rapid clicks never clobber animations
let playbackToken = 0;
let activeAudio: HTMLAudioElement | null = null;
let keepAliveTimer: number | null = null;
let watchdogTimer: number | null = null;
let delayTimer: number | null = null;

function clearTimers() {
  if (typeof window === "undefined") return;
  if (keepAliveTimer !== null) {
    window.clearInterval(keepAliveTimer);
    keepAliveTimer = null;
  }
  if (watchdogTimer !== null) {
    window.clearTimeout(watchdogTimer);
    watchdogTimer = null;
  }
  if (delayTimer !== null) {
    window.clearTimeout(delayTimer);
    delayTimer = null;
  }
}

export function stopSpeech(): void {
  playbackToken += 1;
  clearTimers();
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.src = "";
    } catch {
      // Ignore cleanup errors
    }
    activeAudio = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore browser errors
    }
  }
}

function getVoicesAsync(timeoutMs = 350): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return Promise.resolve([]);
  }
  const existing = window.speechSynthesis.getVoices();
  if (existing && existing.length > 0) {
    return Promise.resolve(existing);
  }
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      try {
        window.speechSynthesis.removeEventListener("voiceschanged", onChange);
      } catch {
        // Ignore
      }
      resolve(window.speechSynthesis.getVoices() || []);
    };
    const onChange = () => finish();
    try {
      window.speechSynthesis.addEventListener("voiceschanged", onChange);
    } catch {
      // Fallback timeout handles it
    }
    window.setTimeout(finish, timeoutMs);
  });
}

function voiceScore(v: SpeechSynthesisVoice, targetLocale: string): number {
  const vl = (v.lang || "").replace(/_/g, "-").toLowerCase();
  const tl = targetLocale.toLowerCase();
  const base = tl.split("-")[0];

  let score = 0;
  if (vl === tl) score += 100;
  else if (vl.startsWith(`${base}-`) || vl === base) score += 70;
  else return 0;

  const name = (v.name || "").toLowerCase();
  if (name.includes("natural") || name.includes("neural") || name.includes("online")) score += 20;
  if (name.includes("google")) score += 15;
  if (name.includes("microsoft")) score += 10;
  if (!v.localService) score += 5;
  return score;
}

export function findBestDeviceVoice(
  locale: string,
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = 0;
  for (const v of voices) {
    const s = voiceScore(v, locale);
    if (s > bestScore) {
      bestScore = s;
      best = v;
    }
  }
  return best;
}

export async function getSupportedTtsReport(): Promise<
  Array<{ locale: string; hasDeviceVoice: boolean; voiceName: string | null; hasServerFallback: boolean }>
> {
  const targets = ["th-TH", "ko-KR", "ja-JP", "zh-CN", "en-US", "en-GB", "fr-FR", "es-ES", "de-DE"];
  const voices = await getVoicesAsync(300);
  return targets.map((locale) => {
    const best = findBestDeviceVoice(locale, voices);
    return {
      locale,
      hasDeviceVoice: Boolean(best),
      voiceName: best?.name || null,
      hasServerFallback: true,
    };
  });
}

async function playViaServerFallback(
  text: string,
  locale: string,
  rate: number,
  token: number,
  onStart?: () => void,
  onEnd?: () => void,
  onError?: (reason?: string) => void
): Promise<void> {
  const chunks = splitSpeechChunks(text, 180);
  if (chunks.length === 0) {
    onEnd?.();
    return;
  }

  let started = false;
  for (const chunk of chunks) {
    if (token !== playbackToken) return;
    const url = `/api/tts?lang=${encodeURIComponent(locale)}&text=${encodeURIComponent(chunk)}`;

    await new Promise<void>((resolve, reject) => {
      const audio = new Audio(url);
      audio.preload = "auto";
      const safeRate = Math.max(0.5, Math.min(1.8, rate));
      audio.playbackRate = safeRate;
      activeAudio = audio;

      audio.onplaying = () => {
        if (token !== playbackToken) {
          audio.pause();
          resolve();
          return;
        }
        // Re-apply playbackRate after playback begins (Safari/Edge safeguard)
        try {
          audio.playbackRate = safeRate;
        } catch {
          // Ignore
        }
        if (!started) {
          started = true;
          onStart?.();
        }
      };

      audio.onended = () => {
        if (activeAudio === audio) activeAudio = null;
        resolve();
      };

      audio.onerror = () => {
        if (activeAudio === audio) activeAudio = null;
        reject(new Error("SERVER_AUDIO_ERROR"));
      };

      audio.play().catch((err) => {
        if (activeAudio === audio) activeAudio = null;
        reject(err);
      });
    }).catch((err) => {
      if (token === playbackToken) {
        onError?.(err instanceof Error ? err.message : "Audio playback failed");
      }
      throw err;
    });
  }

  if (token === playbackToken) {
    onEnd?.();
  }
}

export async function speakText(text: string, options: SpeakOptions = {}): Promise<void> {
  if (typeof window === "undefined") return;
  const cleaned = (text || "").replace(/\s+/g, " ").trim();
  if (!cleaned) return;

  stopSpeech();
  const token = playbackToken;
  const locale = normalizeSpeechLocale(options.lang);
  const rate = Math.max(0.5, Math.min(1.6, options.rate ?? 0.95));
  const pitch = options.pitch ?? 1.0;

  // Always check whether the user's device actually has a voice for this language
  const hasSpeechApi = "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
  const voices = hasSpeechApi ? await getVoicesAsync(280) : [];
  if (token !== playbackToken) return;

  const matchedVoice = hasSpeechApi ? findBestDeviceVoice(locale, voices) : null;

  // If the device lacks a Thai/Korean/Japanese/Chinese (or any target) voice pack,
  // immediately play real MP3 audio via /api/tts with ZERO OS downloads needed!
  if (!hasSpeechApi || !matchedVoice) {
    try {
      await playViaServerFallback(
        cleaned,
        locale,
        rate,
        token,
        options.onStart,
        options.onEnd,
        options.onError
      );
    } catch {
      if (token === playbackToken) options.onEnd?.();
    }
    return;
  }

  // Otherwise play via Web Speech API with Chromium cancel-delay, keep-alive resume,
  // chunking for long text, and automatic fallback to /api/tts on error/timeout.
  const chunks = splitSpeechChunks(cleaned, 170);
  let startedAny = false;
  let fellBack = false;

  const fallbackNow = async () => {
    if (fellBack || token !== playbackToken) return;
    fellBack = true;
    clearTimers();
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
    try {
      await playViaServerFallback(
        cleaned,
        locale,
        rate,
        token,
        startedAny ? undefined : options.onStart,
        options.onEnd,
        options.onError
      );
    } catch {
      if (token === playbackToken) options.onEnd?.();
    }
  };

  // Chromium workaround: let cancel() settle before calling speak()
  await new Promise<void>((resolve) => {
    delayTimer = window.setTimeout(() => {
      delayTimer = null;
      resolve();
    }, 35);
  });
  if (token !== playbackToken) return;

  // Keep-alive prevents Chromium from pausing/stopping long utterances at ~15 seconds
  keepAliveTimer = window.setInterval(() => {
    if (token !== playbackToken) {
      clearTimers();
      return;
    }
    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    } catch {
      // Ignore
    }
  }, 5000);

  try {
    for (const chunk of chunks) {
      if (token !== playbackToken || fellBack) return;

      await new Promise<void>((resolve, reject) => {
        const utter = new SpeechSynthesisUtterance(chunk);
        utter.voice = matchedVoice;
        utter.lang = matchedVoice.lang || locale;
        utter.rate = rate;
        utter.pitch = pitch;

        let chunkStarted = false;
        watchdogTimer = window.setTimeout(() => {
          if (!chunkStarted && token === playbackToken && !fellBack) {
            reject(new Error("TTS_START_TIMEOUT"));
          }
        }, 1100);

        utter.onstart = () => {
          chunkStarted = true;
          if (watchdogTimer !== null) {
            window.clearTimeout(watchdogTimer);
            watchdogTimer = null;
          }
          if (!startedAny && token === playbackToken) {
            startedAny = true;
            options.onStart?.();
          }
        };

        utter.onend = () => {
          if (watchdogTimer !== null) {
            window.clearTimeout(watchdogTimer);
            watchdogTimer = null;
          }
          resolve();
        };

        utter.onerror = (evt) => {
          if (watchdogTimer !== null) {
            window.clearTimeout(watchdogTimer);
            watchdogTimer = null;
          }
          if (evt.error === "canceled" || evt.error === "interrupted") {
            resolve();
            return;
          }
          reject(new Error(evt.error || "TTS_ERROR"));
        };

        try {
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
          window.speechSynthesis.speak(utter);
        } catch (err) {
          reject(err);
        }
      });
    }

    if (token === playbackToken && !fellBack) {
      clearTimers();
      options.onEnd?.();
    }
  } catch {
    await fallbackNow();
  }
}
