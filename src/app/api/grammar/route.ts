import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import {
  ALL_GRAMMAR_TOPICS,
  getGrammarTopicsByLanguage,
} from "@/lib/grammar/catalog";
import {
  getGrammarLanguage,
  GRAMMAR_CATEGORIES,
  GRAMMAR_LANGUAGES,
  GRAMMAR_LEVELS,
  type GrammarCefrLevel,
  type GrammarProgressRow,
} from "@/lib/grammar/types";

export const dynamic = "force-dynamic";

const VALID_LEVELS = new Set<GrammarCefrLevel>(["A1", "A2", "B1", "B2", "C1", "C2"]);

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    const { searchParams } = new URL(req.url);
    const langMeta = getGrammarLanguage(searchParams.get("lang") || "en");
    const langCode = langMeta.code;
    const levelParam = (searchParams.get("level") || "all").trim().toUpperCase();
    const levelFilter = VALID_LEVELS.has(levelParam as GrammarCefrLevel)
      ? (levelParam as GrammarCefrLevel)
      : "all";
    const categoryFilter = (searchParams.get("category") || "all").trim();
    const bookmarkedOnly = searchParams.get("bookmarked") === "1";
    const query = (searchParams.get("q") || "").trim().toLowerCase();

    const bookmarkedSet = new Set<string>();
    const progressMap = new Map<string, GrammarProgressRow>();

    if (user) {
      const db = getDb();
      const bmRows = db
        .prepare(`SELECT topic_id FROM grammar_bookmarks WHERE user_id = ?`)
        .all(user.id) as Array<{ topic_id: string }>;
      for (const r of bmRows) bookmarkedSet.add(r.topic_id);

      const progRows = db
        .prepare(
          `SELECT topic_id, language_code, level_code, score, max_score, accuracy_pct, attempts, xp_earned, completed_at, updated_at
           FROM grammar_progress
           WHERE user_id = ?`
        )
        .all(user.id) as unknown as GrammarProgressRow[];
      for (const r of progRows) progressMap.set(r.topic_id, r);
    }

    const langTopics = getGrammarTopicsByLanguage(langCode);

    // Per-level totals & completed counts for the selected language
    const levelStats: Record<GrammarCefrLevel, { total: number; completed: number }> = {
      A1: { total: 0, completed: 0 },
      A2: { total: 0, completed: 0 },
      B1: { total: 0, completed: 0 },
      B2: { total: 0, completed: 0 },
      C1: { total: 0, completed: 0 },
      C2: { total: 0, completed: 0 },
    };

    const categoryCounts: Record<string, number> = {};
    let langCompleted = 0;
    let langBookmarked = 0;
    let accSum = 0;

    for (const topic of langTopics) {
      levelStats[topic.level].total += 1;
      categoryCounts[topic.category] = (categoryCounts[topic.category] || 0) + 1;
      const prog = progressMap.get(topic.id);
      if (prog) {
        levelStats[topic.level].completed += 1;
        langCompleted += 1;
        accSum += Number(prog.accuracy_pct || 0);
      }
      if (bookmarkedSet.has(topic.id)) {
        langBookmarked += 1;
      }
    }

    const filteredTopics = langTopics
      .filter((topic) => {
        if (levelFilter !== "all" && topic.level !== levelFilter) return false;
        if (categoryFilter !== "all" && topic.category !== categoryFilter) return false;
        if (bookmarkedOnly && !bookmarkedSet.has(topic.id)) return false;
        if (query) {
          const hay = [
            topic.title,
            topic.titleTh,
            topic.summaryTh,
            topic.summaryEn,
            topic.explanationTh,
            topic.explanationEn,
            topic.structure,
            topic.level,
            ...topic.examples.map((e) => `${e.target} ${e.meaningTh} ${e.meaningEn}`),
          ]
            .join(" ")
            .toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      })
      .map((topic) => ({
        ...topic,
        bookmarked: bookmarkedSet.has(topic.id),
        progress: progressMap.get(topic.id) || null,
      }));

    return NextResponse.json({
      user,
      language: langCode,
      languages: GRAMMAR_LANGUAGES,
      levels: GRAMMAR_LEVELS,
      categories: GRAMMAR_CATEGORIES.map((c) => ({
        ...c,
        count: categoryCounts[c.id] || 0,
      })),
      topics: filteredTopics,
      levelStats,
      stats: {
        langTotal: langTopics.length,
        langCompleted,
        langBookmarked,
        avgAccuracy: langCompleted > 0 ? Math.round(accSum / langCompleted) : 0,
        globalTotalTopics: ALL_GRAMMAR_TOPICS.length,
        globalCompleted: progressMap.size,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load Grammar Library." },
      { status: 500 }
    );
  }
}
