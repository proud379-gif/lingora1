export type CefrLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export type LearningCategory =
  | "vocabulary"
  | "grammar"
  | "listening"
  | "speaking"
  | "reading"
  | "writing";

export type ExerciseType =
  | "multiple_choice"
  | "fill_blank"
  | "word_matching"
  | "sentence_ordering"
  | "listening_comprehension"
  | "translation"
  | "pronunciation"
  | "true_false"
  | "reading_comprehension"
  | "quick_quiz";

export interface PronunciationTokenResult {
  token: string;
  status: "exact" | "close" | "missed";
  similarity: number;
}

export interface PronunciationAnalysis {
  score: number;
  passed: boolean;
  tier: "native" | "good" | "practice";
  transcript: string;
  matchedTokens: PronunciationTokenResult[];
  tip: string;
}

export type UserRole = "learner" | "admin";
export type SubscriptionTier = "free" | "pro";

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  firebase_uid: string | null;
  auth_provider: string;
  role: UserRole;
  isAdmin?: boolean;
  email_verified_at: string | null;
  preferred_interface_language: string;
  active_language_id: string | null;
  learning_languages: string[];
  active_cefr_level: CefrLevel;
  daily_goal_minutes: number;
  learning_goals: string[];
  onboarding_completed: boolean;
  total_xp: number;
  weekly_xp: number;
  current_streak: number;
  longest_streak: number;
  last_activity_date: string | null;
  hearts?: number;
  max_hearts?: number;
  hearts_updated_at?: string | null;
  privacy_public_profile: boolean;
  privacy_show_on_leaderboard: boolean;
  privacy_allow_friend_requests: boolean;
  subscription_tier: SubscriptionTier;
  active_plan_code?: string;
  active_frame?: string;
  active_frame_image?: string | null;
  active_theme?: string;
  active_medal?: string;
  has_premium_rewards?: boolean;
  has_exam_prep?: boolean;
  has_ai_conversation?: boolean;
  is_suspended: boolean;
  created_at: string;
  updated_at: string;
}

export interface Language {
  id: string;
  code: string;
  name: string;
  native_name: string;
  script_name: string;
  speech_locale: string;
  is_active: boolean;
  sort_order: number;
}

export interface LevelInfo {
  id: string;
  code: CefrLevel;
  name: string;
  description: string;
  sort_order: number;
}

export interface Course {
  id: string;
  language_id: string;
  level_id: string;
  level_code?: CefrLevel;
  title: string;
  subtitle: string;
  description: string;
  is_premium: boolean;
  is_published: boolean;
  sort_order: number;
}

export interface Lesson {
  id: string;
  course_id: string;
  language_id: string;
  level_code: CefrLevel;
  category: LearningCategory;
  title: string;
  summary: string;
  grammar_notes: string;
  reading_passage: string;
  xp_reward: number;
  estimated_minutes: number;
  is_premium: boolean;
  is_published: boolean;
  sort_order: number;
}

export interface VocabularyItem {
  id: string;
  language_id: string;
  lesson_id: string | null;
  level_code: CefrLevel;
  term: string;
  phonetic: string;
  translation: string;
  part_of_speech: string;
  example_sentence: string;
  example_translation: string;
  audio_url: string | null;
}

export interface AnswerOption {
  id: string;
  question_id: string;
  label: string;
  value: string;
  is_correct: boolean;
  match_pair: string | null;
  sort_order: number;
}

export interface QuestionItem {
  id: string;
  exercise_id: string;
  prompt: string;
  target_text: string;
  hint: string;
  explanation: string;
  audio_text: string;
  passage_text: string;
  metadata: Record<string, unknown>;
  points: number;
  sort_order: number;
  answers: AnswerOption[];
}

export interface ExerciseItem {
  id: string;
  lesson_id: string;
  title: string;
  exercise_type: ExerciseType;
  instructions: string;
  sort_order: number;
  questions: QuestionItem[];
}

export interface UserProgress {
  id: string;
  user_id: string;
  lesson_id: string;
  status: "not_started" | "in_progress" | "completed";
  score: number;
  max_score: number;
  accuracy_pct: number;
  attempts: number;
  completed_at: string | null;
  updated_at: string;
}

export interface UserVocabularyReview {
  id: string;
  user_id: string;
  vocabulary_id: string;
  mastery_level: number;
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  next_review_at: string;
  last_reviewed_at: string | null;
  correct_count: number;
  incorrect_count: number;
  vocabulary?: VocabularyItem;
}

export interface Achievement {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  threshold: number;
  xp_bonus: number;
  badge_code: string;
  unlocked_at?: string | null;
}

export interface DailyActivity {
  id: string;
  user_id: string;
  activity_date: string;
  xp_earned: number;
  lessons_completed: number;
  exercises_completed: number;
  minutes_spent: number;
  daily_goal_met: boolean;
}

export interface DailyMission {
  key: string;
  title: string;
  target: number;
  current: number;
  xp_reward: number;
  completed: boolean;
}

export interface FriendshipRecord {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: "pending" | "accepted" | "declined";
  created_at: string;
  peer?: {
    id: string;
    full_name: string;
    email: string;
    total_xp: number;
    weekly_xp: number;
    current_streak: number;
    active_cefr_level: CefrLevel;
  };
}

export interface SubscriptionRecord {
  id: string;
  user_id: string;
  plan_code:
    | "free"
    | "premium_rewards"
    | "exam_prep"
    | "ai_conversation"
    | "pro_monthly"
    | "pro_yearly";
  status: "active" | "canceled_pending" | "canceled" | "expired" | "trialing" | "past_due" | "pending_configuration";
  provider: string;
  provider_customer_id: string | null;
  provider_subscription_id: string | null;
  started_at?: string | null;
  current_period_end: string | null;
  canceled_at?: string | null;
  auto_renew?: boolean;
  amount_thb?: number;
  updated_at: string;
}

export interface ModerationReport {
  id: string;
  reporter_id: string;
  reporter_name?: string;
  target_type: string;
  target_id: string;
  reason: string;
  details: string;
  status: "open" | "reviewing" | "resolved" | "dismissed";
  reviewed_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeaderboardSettings {
  weekly_reset_day: string;
  xp_per_lesson_bonus: number;
  xp_per_exercise: number;
  streak_multiplier_enabled: boolean;
  global_board_enabled: boolean;
  updated_at: string;
}
