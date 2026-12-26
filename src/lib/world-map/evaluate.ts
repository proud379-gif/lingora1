import { WORLD_DIFFICULTIES, type WorldDifficulty, type WorldMedalTier, type WorldModuleProgressRow, type WorldWritingTask } from "./types";

export function getDifficultyMeta(id: WorldDifficulty) {
  return WORLD_DIFFICULTIES.find((d) => d.id === id) || WORLD_DIFFICULTIES[0];
}

export function computeRecommendedDifficulty(
  progressRows: WorldModuleProgressRow[]
): WorldDifficulty {
  if (progressRows.length === 0) return "intermediate";
  const avgAccuracy =
    progressRows.reduce((sum, r) => sum + Number(r.accuracy_pct || 0), 0) /
    progressRows.length;
  const completedCount = progressRows.length;

  if (completedCount >= 5 && avgAccuracy >= 92) return "expert";
  if (completedCount >= 3 && avgAccuracy >= 83) return "advanced";
  if (completedCount >= 1 && avgAccuracy >= 72) return "upper_intermediate";
  return "intermediate";
}

export function evaluateFreeScenarioResponse(
  text: string,
  keyPhrases: string[],
  langCode: string
): {
  scorePct: number;
  matchedPhrases: string[];
  missingPhrases: string[];
  feedbackTh: string;
  feedbackEn: string;
} {
  const cleaned = text.trim();
  if (!cleaned) {
    return {
      scorePct: 0,
      matchedPhrases: [],
      missingPhrases: keyPhrases,
      feedbackTh: "กรุณาพิมพ์ประโยคตอบกลับตามสถานการณ์ก่อนตรวจคำตอบ",
      feedbackEn: "Please write a response for the scenario before evaluating.",
    };
  }

  const lower = cleaned.toLowerCase();
  const isCjkOrThai = ["ja", "zh", "th", "ko"].includes(langCode);
  const minChars = isCjkOrThai ? 12 : 24;

  const matchedPhrases = keyPhrases.filter((phrase) => {
    const normalized = phrase.trim().toLowerCase();
    return normalized.length > 0 && lower.includes(normalized);
  });
  const missingPhrases = keyPhrases.filter((p) => !matchedPhrases.includes(p));

  const phraseRatio =
    keyPhrases.length > 0 ? matchedPhrases.length / keyPhrases.length : 1;
  const lengthRatio = Math.min(1, cleaned.length / minChars);
  const scorePct = Math.min(100, Math.round(phraseRatio * 70 + lengthRatio * 30));

  if (scorePct >= 80) {
    return {
      scorePct,
      matchedPhrases,
      missingPhrases,
      feedbackTh: "ยอดเยี่ยม! ประโยคของคุณชัดเจน ใช้สำนวนที่เหมาะสมกับบริบทและระดับความสุภาพ",
      feedbackEn: "Excellent! Your response is natural, polite, and contextually accurate.",
    };
  }
  if (scorePct >= 50) {
    return {
      scorePct,
      matchedPhrases,
      missingPhrases,
      feedbackTh: "ใช้ได้แล้ว! ลองเสริมสำนวนเป้าหมายหรือรายละเอียดเพิ่มเพื่อให้ใกล้เคียงเจ้าของภาษามากขึ้น",
      feedbackEn: "Good direction! Try adding one or two target expressions for native nuance.",
    };
  }
  return {
    scorePct,
    matchedPhrases,
    missingPhrases,
    feedbackTh: "ลองขยายประโยคและนำคำสำคัญในคำใบ้มาปรับใช้ให้เข้ากับสถานการณ์จริง",
    feedbackEn: "Expand your sentence and incorporate the suggested key phrases.",
  };
}

export function evaluateWritingChallenge(
  text: string,
  task: WorldWritingTask,
  langCode: string
): {
  scorePct: number;
  passed: boolean;
  lengthOk: boolean;
  matchedConnectors: string[];
  missingConnectors: string[];
  feedbackTh: string;
} {
  const cleaned = text.trim();
  const isCompactScript = ["ja", "zh", "th"].includes(langCode);
  const effectiveLen = isCompactScript ? cleaned.replace(/\s+/g, "").length : cleaned.split(/\s+/).filter(Boolean).length;
  const lengthOk = effectiveLen >= task.minLength;
  const lower = cleaned.toLowerCase();

  const matchedConnectors = task.requiredConnectors.filter((c) =>
    lower.includes(c.trim().toLowerCase())
  );
  const missingConnectors = task.requiredConnectors.filter(
    (c) => !matchedConnectors.includes(c)
  );

  const lengthScore = Math.min(1, effectiveLen / Math.max(1, task.minLength)) * 45;
  const connectorScore =
    task.requiredConnectors.length > 0
      ? (matchedConnectors.length / task.requiredConnectors.length) * 45
      : 45;
  const punctuationScore = /[。.!?؟!]|ครับ|ค่ะ|です|ます|입니다|습니다/.test(cleaned) ? 10 : 5;
  const scorePct = Math.min(100, Math.round(lengthScore + connectorScore + punctuationScore));

  let feedbackTh = "งานเขียนมีโครงสร้างชัดเจน ลองเปรียบเทียบกับคำตอบตัวอย่างเพื่อขัดเกลาสำนวนให้คมขึ้น";
  if (scorePct >= 85) {
    feedbackTh = "ยอดเยี่ยมมาก! คุณใช้คำเชื่อมระดับสูงและโครงสร้างการเขียนได้เป็นธรรมชาติและเป็นมืออาชีพ";
  } else if (scorePct < 60) {
    feedbackTh = "ลองเพิ่มความยาวและใช้คำเชื่อมที่แนะนำให้ครบอย่างน้อย 2–3 คำเพื่อยกระดับความเป็นทางการ";
  }

  return {
    scorePct,
    passed: scorePct >= 65,
    lengthOk,
    matchedConnectors,
    missingConnectors,
    feedbackTh,
  };
}

export function determineEarnedMedals(
  countryProgress: WorldModuleProgressRow[],
  examAccuracyPct: number | null
): WorldMedalTier[] {
  const completedTypes = new Set(countryProgress.map((r) => r.module_type));
  const medals: WorldMedalTier[] = [];
  if (countryProgress.length >= 2) medals.push("bronze");
  if (countryProgress.length >= 4) medals.push("silver");
  if (completedTypes.has("final_exam") && (examAccuracyPct ?? 0) >= 70) {
    medals.push("gold");
  }
  const hasExpertExam = countryProgress.some(
    (r) =>
      r.module_type === "final_exam" &&
      (r.difficulty === "advanced" || r.difficulty === "expert") &&
      r.accuracy_pct >= 88
  );
  if (hasExpertExam && countryProgress.length >= 7) {
    medals.push("diamond");
  }
  return medals;
}
