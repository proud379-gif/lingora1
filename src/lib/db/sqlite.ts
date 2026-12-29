import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import bcrypt from "bcryptjs";
import {
  SEED_ACHIEVEMENTS,
  SEED_LANGUAGES,
  SEED_LEVELS,
  buildSeedCurriculum,
} from "./seed-data";
import { syncListeningStudioSeed } from "@/lib/listening-studio/seed";
import { createPreMigrationBackup } from "./cloud-backup";

declare global {
  // eslint-disable-next-line no-var
  var __lingoraDb: DatabaseSync | undefined;
  // eslint-disable-next-line no-var
  var __lingoraShutdownHooked: boolean | undefined;
}

export function getDbPath(): string {
  const configured = process.env.LINGORA_SQLITE_PATH || "./data/lingora.db";
  return path.isAbsolute(configured)
    ? configured
    : path.join(process.cwd(), configured);
}

function initializeSchema(db: DatabaseSync): void {
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS languages (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      native_name TEXT NOT NULL,
      script_name TEXT NOT NULL,
      speech_locale TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS levels (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      avatar_url TEXT,
      firebase_uid TEXT,
      auth_provider TEXT NOT NULL DEFAULT 'email',
      role TEXT NOT NULL DEFAULT 'learner' CHECK (role IN ('learner', 'admin')),
      email_verified_at TEXT,
      preferred_interface_language TEXT NOT NULL DEFAULT 'en',
      active_language_id TEXT REFERENCES languages(id) ON DELETE SET NULL,
      active_cefr_level TEXT NOT NULL DEFAULT 'A1',
      daily_goal_minutes INTEGER NOT NULL DEFAULT 15,
      learning_goals TEXT NOT NULL DEFAULT '["conversation"]',
      onboarding_completed INTEGER NOT NULL DEFAULT 0,
      total_xp INTEGER NOT NULL DEFAULT 0,
      weekly_xp INTEGER NOT NULL DEFAULT 0,
      current_streak INTEGER NOT NULL DEFAULT 0,
      longest_streak INTEGER NOT NULL DEFAULT 0,
      last_activity_date TEXT,
      privacy_public_profile INTEGER NOT NULL DEFAULT 1,
      privacy_show_on_leaderboard INTEGER NOT NULL DEFAULT 1,
      privacy_allow_friend_requests INTEGER NOT NULL DEFAULT 1,
      subscription_tier TEXT NOT NULL DEFAULT 'free' CHECK (subscription_tier IN ('free', 'pro')),
      is_suspended INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS auth_credentials (
      user_id TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
      password_hash TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      remember_me INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS auth_tokens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      kind TEXT NOT NULL CHECK (kind IN ('verify_email', 'reset_password')),
      expires_at TEXT NOT NULL,
      used_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS magic_login_tokens (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      full_name TEXT,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      used_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      language_id TEXT NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
      level_id TEXT NOT NULL REFERENCES levels(id) ON DELETE RESTRICT,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      is_premium INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS lessons (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      language_id TEXT NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
      level_code TEXT NOT NULL,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      grammar_notes TEXT NOT NULL DEFAULT '',
      reading_passage TEXT NOT NULL DEFAULT '',
      xp_reward INTEGER NOT NULL DEFAULT 40,
      estimated_minutes INTEGER NOT NULL DEFAULT 8,
      is_premium INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS vocabulary (
      id TEXT PRIMARY KEY,
      language_id TEXT NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
      lesson_id TEXT REFERENCES lessons(id) ON DELETE SET NULL,
      level_code TEXT NOT NULL DEFAULT 'A1',
      term TEXT NOT NULL,
      phonetic TEXT NOT NULL DEFAULT '',
      translation TEXT NOT NULL,
      part_of_speech TEXT NOT NULL DEFAULT 'noun',
      example_sentence TEXT NOT NULL,
      example_translation TEXT NOT NULL,
      audio_url TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS exercises (
      id TEXT PRIMARY KEY,
      lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      exercise_type TEXT NOT NULL,
      instructions TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS questions (
      id TEXT PRIMARY KEY,
      exercise_id TEXT NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
      prompt TEXT NOT NULL,
      target_text TEXT NOT NULL DEFAULT '',
      hint TEXT NOT NULL DEFAULT '',
      explanation TEXT NOT NULL DEFAULT '',
      audio_text TEXT NOT NULL DEFAULT '',
      passage_text TEXT NOT NULL DEFAULT '',
      metadata_json TEXT NOT NULL DEFAULT '{}',
      points INTEGER NOT NULL DEFAULT 10,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS answers (
      id TEXT PRIMARY KEY,
      question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      value TEXT NOT NULL,
      is_correct INTEGER NOT NULL DEFAULT 0,
      match_pair TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS user_progress (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'not_started',
      score INTEGER NOT NULL DEFAULT 0,
      max_score INTEGER NOT NULL DEFAULT 0,
      accuracy_pct INTEGER NOT NULL DEFAULT 0,
      attempts INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, lesson_id)
    );

    CREATE TABLE IF NOT EXISTS user_vocabulary (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      vocabulary_id TEXT NOT NULL REFERENCES vocabulary(id) ON DELETE CASCADE,
      mastery_level INTEGER NOT NULL DEFAULT 0,
      ease_factor REAL NOT NULL DEFAULT 2.5,
      interval_days INTEGER NOT NULL DEFAULT 0,
      repetitions INTEGER NOT NULL DEFAULT 0,
      next_review_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_reviewed_at TEXT,
      correct_count INTEGER NOT NULL DEFAULT 0,
      incorrect_count INTEGER NOT NULL DEFAULT 0,
      UNIQUE (user_id, vocabulary_id)
    );

    CREATE TABLE IF NOT EXISTS achievements (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      threshold INTEGER NOT NULL DEFAULT 1,
      xp_bonus INTEGER NOT NULL DEFAULT 25,
      badge_code TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_achievements (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      achievement_id TEXT NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
      unlocked_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, achievement_id)
    );

    CREATE TABLE IF NOT EXISTS daily_activity (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      activity_date TEXT NOT NULL,
      xp_earned INTEGER NOT NULL DEFAULT 0,
      lessons_completed INTEGER NOT NULL DEFAULT 0,
      exercises_completed INTEGER NOT NULL DEFAULT 0,
      minutes_spent INTEGER NOT NULL DEFAULT 0,
      daily_goal_met INTEGER NOT NULL DEFAULT 0,
      UNIQUE (user_id, activity_date)
    );

    CREATE TABLE IF NOT EXISTS friendships (
      id TEXT PRIMARY KEY,
      requester_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      addressee_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (requester_id, addressee_id)
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
      plan_code TEXT NOT NULL DEFAULT 'free',
      status TEXT NOT NULL DEFAULT 'active',
      provider TEXT NOT NULL DEFAULT 'stripe',
      provider_customer_id TEXT,
      provider_subscription_id TEXT,
      current_period_end TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      kind TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS moderation_reports (
      id TEXT PRIMARY KEY,
      reporter_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      reason TEXT NOT NULL,
      details TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'open',
      reviewed_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS leaderboard_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      weekly_reset_day TEXT NOT NULL DEFAULT 'Monday',
      xp_per_lesson_bonus INTEGER NOT NULL DEFAULT 25,
      xp_per_exercise INTEGER NOT NULL DEFAULT 10,
      streak_multiplier_enabled INTEGER NOT NULL DEFAULT 1,
      global_board_enabled INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS adventure_curriculum (
      language_code TEXT PRIMARY KEY,
      track_json TEXT NOT NULL,
      updated_by TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS user_adventure_progress (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      language_code TEXT NOT NULL,
      stage_id TEXT NOT NULL,
      xp_earned INTEGER NOT NULL DEFAULT 0,
      accuracy_pct INTEGER NOT NULL DEFAULT 100,
      completed_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, stage_id)
    );

    CREATE TABLE IF NOT EXISTS world_map_progress (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      country_code TEXT NOT NULL,
      module_id TEXT NOT NULL,
      module_type TEXT NOT NULL,
      difficulty TEXT NOT NULL DEFAULT 'intermediate',
      score INTEGER NOT NULL DEFAULT 0,
      max_score INTEGER NOT NULL DEFAULT 100,
      accuracy_pct INTEGER NOT NULL DEFAULT 0,
      attempts INTEGER NOT NULL DEFAULT 1,
      xp_earned INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, country_code, module_id)
    );

    CREATE TABLE IF NOT EXISTS world_map_medals (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      country_code TEXT NOT NULL,
      medal_tier TEXT NOT NULL CHECK (medal_tier IN ('bronze', 'silver', 'gold', 'diamond')),
      earned_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, country_code, medal_tier)
    );

    CREATE TABLE IF NOT EXISTS world_map_drafts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      country_code TEXT NOT NULL,
      module_id TEXT NOT NULL,
      response_json TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, country_code, module_id)
    );

    CREATE TABLE IF NOT EXISTS listening_studio_categories (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name_th TEXT NOT NULL,
      name_en TEXT NOT NULL,
      description_th TEXT NOT NULL DEFAULT '',
      emoji TEXT NOT NULL DEFAULT '🎧',
      theme_color TEXT NOT NULL DEFAULT 'blue',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS listening_studio_words (
      id TEXT PRIMARY KEY,
      category_id TEXT NOT NULL REFERENCES listening_studio_categories(id) ON DELETE CASCADE,
      language_code TEXT NOT NULL,
      level_code TEXT NOT NULL DEFAULT 'A1',
      term TEXT NOT NULL,
      thai_reading TEXT NOT NULL,
      meaning_th TEXT NOT NULL,
      meaning_en TEXT NOT NULL DEFAULT '',
      visual_emoji TEXT NOT NULL DEFAULT '✨',
      image_url TEXT,
      example_sentence TEXT NOT NULL DEFAULT '',
      example_meaning_th TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS listening_studio_migrations (
      id TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS grammar_bookmarks (
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      topic_id TEXT NOT NULL,
      language_code TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, topic_id)
    );

    CREATE TABLE IF NOT EXISTS grammar_progress (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      topic_id TEXT NOT NULL,
      language_code TEXT NOT NULL,
      level_code TEXT NOT NULL,
      score INTEGER NOT NULL DEFAULT 0,
      max_score INTEGER NOT NULL DEFAULT 0,
      accuracy_pct INTEGER NOT NULL DEFAULT 0,
      attempts INTEGER NOT NULL DEFAULT 1,
      xp_earned INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, topic_id)
    );

    CREATE TABLE IF NOT EXISTS subscription_grants (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      plan_code TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      expires_at TEXT NOT NULL,
      auto_renew INTEGER NOT NULL DEFAULT 1,
      canceled_at TEXT,
      payment_order_id TEXT,
      amount_thb INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS payment_orders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      plan_code TEXT NOT NULL,
      action_kind TEXT NOT NULL DEFAULT 'subscribe',
      payment_method TEXT NOT NULL DEFAULT 'promptpay',
      amount_thb INTEGER NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'THB',
      status TEXT NOT NULL DEFAULT 'pending_payment',
      reference_code TEXT NOT NULL UNIQUE,
      provider_session_id TEXT,
      payment_proof_note TEXT,
      payment_slip_url TEXT,
      verified_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
      verified_at TEXT,
      period_start TEXT,
      period_end TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS exam_attempts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      language_code TEXT NOT NULL,
      level_code TEXT NOT NULL,
      mode TEXT NOT NULL DEFAULT 'simulation',
      total_questions INTEGER NOT NULL DEFAULT 0,
      correct_count INTEGER NOT NULL DEFAULT 0,
      score_pct INTEGER NOT NULL DEFAULT 0,
      duration_seconds INTEGER NOT NULL DEFAULT 0,
      category_breakdown_json TEXT NOT NULL DEFAULT '{}',
      weakest_categories_json TEXT NOT NULL DEFAULT '[]',
      answers_detail_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ai_conversation_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      language_code TEXT NOT NULL,
      cefr_level TEXT NOT NULL DEFAULT 'B1',
      scenario_id TEXT NOT NULL,
      title TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ai_conversation_messages (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL REFERENCES ai_conversation_sessions(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
      content TEXT NOT NULL,
      analysis_json TEXT,
      usage_month TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admin_activity_logs (
      id TEXT PRIMARY KEY,
      admin_user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      action TEXT NOT NULL,
      target_user_id TEXT,
      entity_id TEXT,
      summary TEXT NOT NULL,
      details_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ai_profile_frames (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      prompt TEXT NOT NULL,
      style TEXT NOT NULL,
      title TEXT NOT NULL,
      image_data_url TEXT NOT NULL,
      provider TEXT NOT NULL DEFAULT 'lingora-studio-png',
      usage_month TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ai_frame_usage_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      style TEXT NOT NULL,
      provider TEXT NOT NULL DEFAULT 'lingora-studio-png',
      usage_month TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Safe additive migrations for existing databases without losing user data
  const profileCols = db.prepare(`PRAGMA table_info(profiles)`).all() as Array<{ name: string }>;
  const existingColNames = new Set(profileCols.map((c) => c.name));
  if (!existingColNames.has("avatar_url")) {
    db.exec(`ALTER TABLE profiles ADD COLUMN avatar_url TEXT;`);
  }
  if (!existingColNames.has("firebase_uid")) {
    db.exec(`ALTER TABLE profiles ADD COLUMN firebase_uid TEXT;`);
  }
  if (!existingColNames.has("auth_provider")) {
    db.exec(`ALTER TABLE profiles ADD COLUMN auth_provider TEXT NOT NULL DEFAULT 'email';`);
  }
  if (!existingColNames.has("learning_languages")) {
    db.exec(`ALTER TABLE profiles ADD COLUMN learning_languages TEXT NOT NULL DEFAULT '["lang-en"]';`);
  }
  if (!existingColNames.has("hearts")) {
    db.exec(`ALTER TABLE profiles ADD COLUMN hearts INTEGER NOT NULL DEFAULT 5;`);
  }
  if (!existingColNames.has("hearts_updated_at")) {
    db.exec(`ALTER TABLE profiles ADD COLUMN hearts_updated_at TEXT;`);
  }
  if (!existingColNames.has("active_frame")) {
    db.exec(`ALTER TABLE profiles ADD COLUMN active_frame TEXT NOT NULL DEFAULT 'none';`);
  }
  if (!existingColNames.has("active_theme")) {
    db.exec(`ALTER TABLE profiles ADD COLUMN active_theme TEXT NOT NULL DEFAULT 'default';`);
  }
  if (!existingColNames.has("active_medal")) {
    db.exec(`ALTER TABLE profiles ADD COLUMN active_medal TEXT NOT NULL DEFAULT 'none';`);
  }
  if (!existingColNames.has("active_frame_image")) {
    db.exec(`ALTER TABLE profiles ADD COLUMN active_frame_image TEXT;`);
  }

  const subCols = db.prepare(`PRAGMA table_info(subscriptions)`).all() as Array<{ name: string }>;
  const existingSubCols = new Set(subCols.map((c) => c.name));
  if (!existingSubCols.has("started_at")) {
    db.exec(`ALTER TABLE subscriptions ADD COLUMN started_at TEXT;`);
  }
  if (!existingSubCols.has("canceled_at")) {
    db.exec(`ALTER TABLE subscriptions ADD COLUMN canceled_at TEXT;`);
  }
  if (!existingSubCols.has("auto_renew")) {
    db.exec(`ALTER TABLE subscriptions ADD COLUMN auto_renew INTEGER NOT NULL DEFAULT 1;`);
  }
  if (!existingSubCols.has("amount_thb")) {
    db.exec(`ALTER TABLE subscriptions ADD COLUMN amount_thb INTEGER NOT NULL DEFAULT 0;`);
  }
  db.exec(
    `CREATE INDEX IF NOT EXISTS idx_sub_grants_user_status ON subscription_grants(user_id, status, expires_at);`
  );
  db.exec(
    `CREATE INDEX IF NOT EXISTS idx_payment_orders_user ON payment_orders(user_id, created_at);`
  );
  db.exec(
    `CREATE INDEX IF NOT EXISTS idx_exam_attempts_user ON exam_attempts(user_id, created_at);`
  );
  db.exec(
    `CREATE INDEX IF NOT EXISTS idx_ai_msgs_user_month ON ai_conversation_messages(user_id, usage_month, role);`
  );
  db.exec(
    `CREATE INDEX IF NOT EXISTS idx_admin_logs_created ON admin_activity_logs(created_at DESC);`
  );
  db.exec(
    `CREATE INDEX IF NOT EXISTS idx_ai_frames_user_created ON ai_profile_frames(user_id, created_at DESC);`
  );
  db.exec(
    `CREATE INDEX IF NOT EXISTS idx_ai_frame_usage_user_month ON ai_frame_usage_logs(user_id, usage_month, created_at DESC);`
  );
  db.exec(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_firebase_uid ON profiles(firebase_uid) WHERE firebase_uid IS NOT NULL;`
  );

  const activityCols = db.prepare(`PRAGMA table_info(daily_activity)`).all() as Array<{ name: string }>;
  const existingActivityCols = new Set(activityCols.map((c) => c.name));
  if (!existingActivityCols.has("claimed_missions")) {
    db.exec(`ALTER TABLE daily_activity ADD COLUMN claimed_missions TEXT NOT NULL DEFAULT '[]';`);
  }

  const lsWordCols = db.prepare(`PRAGMA table_info(listening_studio_words)`).all() as Array<{ name: string }>;
  const existingLsWordCols = new Set(lsWordCols.map((c) => c.name));
  if (!existingLsWordCols.has("level_code")) {
    db.exec(`ALTER TABLE listening_studio_words ADD COLUMN level_code TEXT NOT NULL DEFAULT 'A1';`);
  }
  db.exec(
    `CREATE INDEX IF NOT EXISTS idx_ls_words_lang_cat_lvl ON listening_studio_words(language_code, category_id, level_code);`
  );
  db.exec(
    `CREATE INDEX IF NOT EXISTS idx_ls_words_cat ON listening_studio_words(category_id);`
  );
  db.exec(
    `CREATE INDEX IF NOT EXISTS idx_grammar_progress_user_lang ON grammar_progress(user_id, language_code);`
  );
  db.exec(
    `CREATE INDEX IF NOT EXISTS idx_grammar_bookmarks_user_lang ON grammar_bookmarks(user_id, language_code);`
  );
}

function insertExerciseDeck(
  db: DatabaseSync,
  exercises: ReturnType<typeof buildSeedCurriculum>["exercises"],
  ignoreExisting: boolean
): void {
  const verb = ignoreExisting ? "INSERT OR IGNORE" : "INSERT";
  const insertExercise = db.prepare(
    `${verb} INTO exercises (id, lesson_id, title, exercise_type, instructions, sort_order)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  const insertQuestion = db.prepare(
    `${verb} INTO questions (id, exercise_id, prompt, target_text, hint, explanation, audio_text, passage_text, points, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertAnswer = db.prepare(
    `${verb} INTO answers (id, question_id, label, value, is_correct, match_pair, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );

  for (const ex of exercises) {
    insertExercise.run(ex.id, ex.lesson_id, ex.title, ex.exercise_type, ex.instructions, ex.sort_order);
    for (const q of ex.questions) {
      insertQuestion.run(q.id, ex.id, q.prompt, q.target_text, q.hint, q.explanation, q.audio_text, q.passage_text, q.points, q.sort_order);
      for (const a of q.answers) {
        insertAnswer.run(a.id, q.id, a.label, a.value, a.is_correct ? 1 : 0, a.match_pair ?? null, a.sort_order);
      }
    }
  }
}

function syncInteractiveCurriculum(db: DatabaseSync): void {
  const langCount = (db.prepare("SELECT COUNT(*) as count FROM languages").get() as { count: number }).count;
  if (langCount === 0) return;

  const { courses, lessons, vocabulary, exercises } = buildSeedCurriculum();
  const existingCount = (db.prepare("SELECT COUNT(*) as count FROM exercises").get() as { count: number }).count;
  const existingQuickQuiz = (
    db.prepare("SELECT COUNT(*) as count FROM exercises WHERE exercise_type = 'quick_quiz'").get() as { count: number }
  ).count;

  if (
    langCount >= SEED_LANGUAGES.length &&
    existingCount >= exercises.length &&
    existingQuickQuiz > 0
  ) {
    return;
  }

  db.exec("BEGIN TRANSACTION");
  try {
    const insertLang = db.prepare(
      `INSERT OR IGNORE INTO languages (id, code, name, native_name, script_name, speech_locale, is_active, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?)`
    );
    for (const l of SEED_LANGUAGES) {
      insertLang.run(l.id, l.code, l.name, l.native_name, l.script_name, l.speech_locale, l.sort_order);
    }

    const insertCourse = db.prepare(
      `INSERT OR IGNORE INTO courses (id, language_id, level_id, title, subtitle, description, is_premium, is_published, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`
    );
    for (const c of courses) {
      insertCourse.run(c.id, c.language_id, c.level_id, c.title, c.subtitle, c.description, c.is_premium ? 1 : 0, c.sort_order);
    }

    const insertLesson = db.prepare(
      `INSERT OR IGNORE INTO lessons (id, course_id, language_id, level_code, category, title, summary, grammar_notes, reading_passage, xp_reward, estimated_minutes, is_premium, is_published, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
    );
    for (const ls of lessons) {
      insertLesson.run(
        ls.id,
        ls.course_id,
        ls.language_id,
        ls.level_code,
        ls.category,
        ls.title,
        ls.summary,
        ls.grammar_notes,
        ls.reading_passage,
        ls.xp_reward,
        ls.estimated_minutes,
        ls.is_premium ? 1 : 0,
        ls.sort_order
      );
    }

    const insertVocab = db.prepare(
      `INSERT OR IGNORE INTO vocabulary (id, language_id, lesson_id, level_code, term, phonetic, translation, part_of_speech, example_sentence, example_translation)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const v of vocabulary) {
      insertVocab.run(v.id, v.language_id, v.lesson_id, v.level_code, v.term, v.phonetic, v.translation, v.part_of_speech, v.example_sentence, v.example_translation);
    }

    insertExerciseDeck(db, exercises, true);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

function seedIfEmpty(db: DatabaseSync): void {
  const row = db.prepare("SELECT COUNT(*) as count FROM languages").get() as { count: number };
  if (row.count > 0) return;

  db.exec("BEGIN TRANSACTION");
  try {
    const insertLang = db.prepare(
      `INSERT INTO languages (id, code, name, native_name, script_name, speech_locale, is_active, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?)`
    );
    for (const l of SEED_LANGUAGES) {
      insertLang.run(l.id, l.code, l.name, l.native_name, l.script_name, l.speech_locale, l.sort_order);
    }

    const insertLevel = db.prepare(
      `INSERT INTO levels (id, code, name, description, sort_order) VALUES (?, ?, ?, ?, ?)`
    );
    for (const lv of SEED_LEVELS) {
      insertLevel.run(lv.id, lv.code, lv.name, lv.description, lv.sort_order);
    }

    const { courses, lessons, vocabulary, exercises } = buildSeedCurriculum();

    const insertCourse = db.prepare(
      `INSERT INTO courses (id, language_id, level_id, title, subtitle, description, is_premium, is_published, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`
    );
    for (const c of courses) {
      insertCourse.run(c.id, c.language_id, c.level_id, c.title, c.subtitle, c.description, c.is_premium ? 1 : 0, c.sort_order);
    }

    const insertLesson = db.prepare(
      `INSERT INTO lessons (id, course_id, language_id, level_code, category, title, summary, grammar_notes, reading_passage, xp_reward, estimated_minutes, is_premium, is_published, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
    );
    for (const ls of lessons) {
      insertLesson.run(
        ls.id,
        ls.course_id,
        ls.language_id,
        ls.level_code,
        ls.category,
        ls.title,
        ls.summary,
        ls.grammar_notes,
        ls.reading_passage,
        ls.xp_reward,
        ls.estimated_minutes,
        ls.is_premium ? 1 : 0,
        ls.sort_order
      );
    }

    const insertVocab = db.prepare(
      `INSERT INTO vocabulary (id, language_id, lesson_id, level_code, term, phonetic, translation, part_of_speech, example_sentence, example_translation)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const v of vocabulary) {
      insertVocab.run(v.id, v.language_id, v.lesson_id, v.level_code, v.term, v.phonetic, v.translation, v.part_of_speech, v.example_sentence, v.example_translation);
    }

    insertExerciseDeck(db, exercises, false);

    const insertAchievement = db.prepare(
      `INSERT INTO achievements (id, slug, title, description, category, threshold, xp_bonus, badge_code)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const ach of SEED_ACHIEVEMENTS) {
      insertAchievement.run(ach.id, ach.slug, ach.title, ach.description, ach.category, ach.threshold, ach.xp_bonus, ach.badge_code);
    }

    db.prepare(
      `INSERT INTO leaderboard_settings (id, weekly_reset_day, xp_per_lesson_bonus, xp_per_exercise, streak_multiplier_enabled, global_board_enabled)
       VALUES (1, 'Monday', 25, 10, 1, 1)`
    ).run();

    // Seed initial learner peers, demo learner, and platform administrator
    const defaultPasswordHash = bcrypt.hashSync("Lingora2026!", 10);
    const adminPasswordHash = bcrypt.hashSync("AdminLingora2026!", 10);
    const today = new Date().toISOString().slice(0, 10);

    const seedUsers = [
      {
        id: "usr-admin-01",
        email: "admin@lingora.app",
        full_name: "Claire Moreau",
        role: "admin",
        lang: "lang-fr",
        level: "C1",
        xp: 2450,
        weekly_xp: 410,
        streak: 14,
        tier: "pro",
        hash: adminPasswordHash,
      },
      {
        id: "usr-learner-01",
        email: "alex@lingora.app",
        full_name: "Alex Chen",
        role: "learner",
        lang: "lang-ja",
        level: "A2",
        xp: 640,
        weekly_xp: 185,
        streak: 5,
        tier: "free",
        hash: defaultPasswordHash,
      },
      {
        id: "usr-peer-02",
        email: "sofia.lindqvist@lingora.app",
        full_name: "Sofia Lindqvist",
        role: "learner",
        lang: "lang-es",
        level: "B1",
        xp: 1280,
        weekly_xp: 340,
        streak: 9,
        tier: "pro",
        hash: defaultPasswordHash,
      },
      {
        id: "usr-peer-03",
        email: "daniel.park@lingora.app",
        full_name: "Daniel Park",
        role: "learner",
        lang: "lang-de",
        level: "A2",
        xp: 920,
        weekly_xp: 260,
        streak: 6,
        tier: "free",
        hash: defaultPasswordHash,
      },
      {
        id: "usr-peer-04",
        email: "hana.sato@lingora.app",
        full_name: "Hana Sato",
        role: "learner",
        lang: "lang-en",
        level: "B2",
        xp: 1510,
        weekly_xp: 390,
        streak: 11,
        tier: "pro",
        hash: defaultPasswordHash,
      },
    ];

    const insertProfile = db.prepare(
      `INSERT INTO profiles (id, email, full_name, role, email_verified_at, preferred_interface_language, active_language_id, active_cefr_level, daily_goal_minutes, learning_goals, onboarding_completed, total_xp, weekly_xp, current_streak, longest_streak, last_activity_date, subscription_tier)
       VALUES (?, ?, ?, ?, datetime('now'), 'en', ?, ?, 20, '["career","travel"]', 1, ?, ?, ?, ?, ?, ?)`
    );
    const insertCred = db.prepare(
      `INSERT INTO auth_credentials (user_id, password_hash) VALUES (?, ?)`
    );
    const insertSub = db.prepare(
      `INSERT INTO subscriptions (id, user_id, plan_code, status, provider) VALUES (?, ?, ?, 'active', 'stripe')`
    );

    for (const u of seedUsers) {
      insertProfile.run(
        u.id,
        u.email,
        u.full_name,
        u.role,
        u.lang,
        u.level,
        u.xp,
        u.weekly_xp,
        u.streak,
        u.streak,
        today,
        u.tier
      );
      insertCred.run(u.id, u.hash);
      insertSub.run(crypto.randomUUID(), u.id, u.tier === "pro" ? "pro_monthly" : "free");
    }

    // Seed starter friendships and activity for Alex Chen so dashboard & friends leaderboard have real relational data
    db.prepare(
      `INSERT INTO friendships (id, requester_id, addressee_id, status) VALUES (?, 'usr-learner-01', 'usr-peer-02', 'accepted')`
    ).run(crypto.randomUUID());
    db.prepare(
      `INSERT INTO friendships (id, requester_id, addressee_id, status) VALUES (?, 'usr-peer-03', 'usr-learner-01', 'accepted')`
    ).run(crypto.randomUUID());

    // 7-day activity history for Alex
    const insertActivity = db.prepare(
      `INSERT INTO daily_activity (id, user_id, activity_date, xp_earned, lessons_completed, exercises_completed, minutes_spent, daily_goal_met)
       VALUES (?, 'usr-learner-01', ?, ?, ?, ?, ?, ?)`
    );
    const sampleXp = [35, 50, 0, 45, 65, 80, 45];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      const xp = sampleXp[6 - i];
      insertActivity.run(crypto.randomUUID(), d, xp, xp > 0 ? 1 : 0, xp > 0 ? 3 : 0, xp > 0 ? 15 : 0, xp >= 45 ? 1 : 0);
    }

    // Completed lesson 1 for Alex in Japanese
    db.prepare(
      `INSERT INTO user_progress (id, user_id, lesson_id, status, score, max_score, accuracy_pct, attempts, completed_at)
       VALUES (?, 'usr-learner-01', 'lesson-ja-1', 'completed', 45, 45, 100, 1, datetime('now'))`
    ).run(crypto.randomUUID());

    db.prepare(
      `INSERT INTO user_achievements (id, user_id, achievement_id) VALUES (?, 'usr-learner-01', 'ach-first-lesson')`
    ).run(crypto.randomUUID());

    db.prepare(
      `INSERT INTO moderation_reports (id, reporter_id, target_type, target_id, reason, details, status)
       VALUES (?, 'usr-peer-02', 'lesson', 'lesson-es-3', 'Audio clarity feedback', 'Requested slightly slower cadence on question 1 listening prompt.', 'open')`
    ).run(crypto.randomUUID());

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function getDb(): DatabaseSync {
  if (globalThis.__lingoraDb) return globalThis.__lingoraDb;

  const dbPath = getDbPath();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const existedBeforeBoot = fs.existsSync(dbPath) && fs.statSync(dbPath).size > 0;

  const db = new DatabaseSync(dbPath);
  db.exec(`PRAGMA busy_timeout = 5000;`);

  // Automatically flush WAL & create a safe pre-boot backup of existing user data before migrations
  if (existedBeforeBoot) {
    createPreMigrationBackup(db, dbPath);
  }

  initializeSchema(db);
  seedIfEmpty(db);
  syncInteractiveCurriculum(db);
  syncListeningStudioSeed(db);

  // Checkpoint WAL on graceful shutdown/redeploy so no user transaction stays stuck in -wal
  if (!globalThis.__lingoraShutdownHooked && typeof process !== "undefined") {
    globalThis.__lingoraShutdownHooked = true;
    const flushOnExit = () => {
      try {
        globalThis.__lingoraDb?.exec(`PRAGMA wal_checkpoint(TRUNCATE);`);
      } catch {
        // Ignore shutdown flush errors
      }
    };
    process.once("SIGTERM", flushOnExit);
    process.once("SIGINT", flushOnExit);
    process.once("beforeExit", flushOnExit);
  }

  globalThis.__lingoraDb = db;
  return db;
}
