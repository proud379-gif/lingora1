import type { PronunciationAnalysis, PronunciationTokenResult } from "@/types/lingora";

const CJK_OR_KANA_RE = /[\u3040-\u30ff\u4e00-\u9fff]/;

export function stripPunctuationAndSpaces(value: string): string {
  return value
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:'"¿¡。、！？「」『』()\-–—]/g, "")
    .replace(/\s+/g, " ");
}

function foldDiacritics(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

function tokenSimilarity(a: string, b: string): number {
  const cleanA = stripPunctuationAndSpaces(a);
  const cleanB = stripPunctuationAndSpaces(b);
  if (!cleanA || !cleanB) return 0;
  if (cleanA === cleanB) return 1;

  const foldedA = foldDiacritics(cleanA);
  const foldedB = foldDiacritics(cleanB);
  if (foldedA === foldedB) return 0.92;

  const maxLen = Math.max(foldedA.length, foldedB.length);
  const dist = levenshtein(foldedA, foldedB);
  return Math.max(0, 1 - dist / Math.max(1, maxLen));
}

function tokenizeDisplayAndClean(text: string): string[] {
  const normalized = text.normalize("NFKC").trim();
  if (!normalized) return [];

  if (/\s/.test(normalized) && !CJK_OR_KANA_RE.test(normalized)) {
    return normalized
      .split(/\s+/)
      .map((w) => w.replace(/^[.,!?;:'"¿¡()]+|[.,!?;:'"¿¡()]+$/g, ""))
      .filter(Boolean);
  }

  // Segment CJK/Japanese or mixed strings cleanly by word runs / non-punctuation characters
  if (CJK_OR_KANA_RE.test(normalized)) {
    return Array.from(normalized).filter((ch) => !/[\s.,!?;:'"¿¡。、！？「」『』()]/.test(ch));
  }

  return [normalized.replace(/[.,!?;:'"¿¡]/g, "")].filter(Boolean);
}

/**
 * Evaluate spoken transcript vs target text with per-token phonological/edit-distance scoring.
 */
export function evaluatePronunciation(
  targetText: string,
  transcriptRaw: string
): PronunciationAnalysis {
  const raw = String(transcriptRaw || "").trim();
  const targetTokens = tokenizeDisplayAndClean(targetText);

  if (!raw) {
    return {
      score: 0,
      passed: false,
      tier: "practice",
      transcript: "",
      matchedTokens: targetTokens.map((token) => ({ token, status: "missed", similarity: 0 })),
      tip: "Speak clearly into your microphone or type what you pronounced to receive feedback.",
    };
  }

  if (stripPunctuationAndSpaces(raw) === "__manual_spoken_verified__") {
    return {
      score: 90,
      passed: true,
      tier: "native",
      transcript: targetText,
      matchedTokens: targetTokens.map((token) => ({ token, status: "exact", similarity: 0.9 })),
      tip: "Spoken rhythm confirmed. Use your microphone anytime for real-time word accuracy.",
    };
  }

  const spokenTokens = tokenizeDisplayAndClean(raw);
  const usedSpoken = new Set<number>();

  const matchedTokens: PronunciationTokenResult[] = targetTokens.map((targetTok) => {
    let bestSim = 0;
    let bestIdx = -1;

    for (let j = 0; j < spokenTokens.length; j++) {
      if (usedSpoken.has(j)) continue;
      const sim = tokenSimilarity(targetTok, spokenTokens[j]);
      if (sim > bestSim) {
        bestSim = sim;
        bestIdx = j;
      }
    }

    // Fallback check against any spoken token in case of repeated words
    if (bestSim < 0.5) {
      for (let j = 0; j < spokenTokens.length; j++) {
        const sim = tokenSimilarity(targetTok, spokenTokens[j]);
        if (sim > bestSim) {
          bestSim = sim;
          bestIdx = -1;
        }
      }
    }

    if (bestIdx >= 0 && bestSim >= 0.55) {
      usedSpoken.add(bestIdx);
    }

    const status: PronunciationTokenResult["status"] =
      bestSim >= 0.85 ? "exact" : bestSim >= 0.52 ? "close" : "missed";

    return {
      token: targetTok,
      status,
      similarity: Number(bestSim.toFixed(2)),
    };
  });

  const avgTokenScore =
    matchedTokens.length > 0
      ? matchedTokens.reduce((acc, item) => acc + item.similarity, 0) / matchedTokens.length
      : tokenSimilarity(targetText, raw);

  const fullStringScore = tokenSimilarity(targetText, raw);
  const combined = Math.round(Math.min(100, Math.max(0, (avgTokenScore * 0.7 + fullStringScore * 0.3) * 100)));
  const tier: PronunciationAnalysis["tier"] =
    combined >= 85 ? "native" : combined >= 60 ? "good" : "practice";
  const passed = combined >= 60;

  const focusWords = matchedTokens
    .filter((t) => t.status !== "exact")
    .slice(0, 3)
    .map((t) => `"${t.token}"`);

  const tip =
    tier === "native"
      ? "Clear articulation and steady cadence across key syllables."
      : focusWords.length > 0
      ? `Focus clearly on ${focusWords.join(", ")}. Replay 0.7x audio to match rhythm.`
      : "Slow slightly between syllables and project consonants clearly.";

  return {
    score: combined,
    passed,
    tier,
    transcript: raw,
    matchedTokens,
    tip,
  };
}
