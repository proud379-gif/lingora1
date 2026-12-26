-- ============================================================================
-- LINGORA Row Level Security (RLS) Policies & Supabase Storage Setup
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- Enable RLS across all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.languages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vocabulary ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_vocabulary ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leaderboard_settings ENABLE ROW LEVEL SECURITY;

-- Profiles: users read own profile + public leaderboard profiles; users update own non-privileged fields; admins manage all
CREATE POLICY "profiles_select_own_or_public" ON public.profiles
  FOR SELECT USING (
    auth.uid() = id OR privacy_public_profile = TRUE OR public.is_admin()
  );

CREATE POLICY "profiles_insert_self" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_self" ON public.profiles
  FOR UPDATE USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (
    public.is_admin() OR (
      auth.uid() = id
      AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
      AND subscription_tier = (SELECT p.subscription_tier FROM public.profiles p WHERE p.id = auth.uid())
    )
  );

-- Curriculum tables: readable by authenticated users (published) or admins (all)
CREATE POLICY "languages_read" ON public.languages FOR SELECT USING (is_active = TRUE OR public.is_admin());
CREATE POLICY "languages_admin_write" ON public.languages FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "levels_read" ON public.levels FOR SELECT USING (TRUE);
CREATE POLICY "levels_admin_write" ON public.levels FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "courses_read" ON public.courses FOR SELECT USING (is_published = TRUE OR public.is_admin());
CREATE POLICY "courses_admin_write" ON public.courses FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "lessons_read" ON public.lessons FOR SELECT USING (is_published = TRUE OR public.is_admin());
CREATE POLICY "lessons_admin_write" ON public.lessons FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "vocabulary_read" ON public.vocabulary FOR SELECT USING (TRUE);
CREATE POLICY "vocabulary_admin_write" ON public.vocabulary FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "exercises_read" ON public.exercises FOR SELECT USING (TRUE);
CREATE POLICY "exercises_admin_write" ON public.exercises FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "questions_read" ON public.questions FOR SELECT USING (TRUE);
CREATE POLICY "questions_admin_write" ON public.questions FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "answers_read" ON public.answers FOR SELECT USING (TRUE);
CREATE POLICY "answers_admin_write" ON public.answers FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- User-owned learning telemetry
CREATE POLICY "user_progress_own" ON public.user_progress
  FOR ALL USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "user_vocabulary_own" ON public.user_vocabulary
  FOR ALL USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "achievements_read" ON public.achievements FOR SELECT USING (TRUE);
CREATE POLICY "achievements_admin_write" ON public.achievements FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "user_achievements_read" ON public.user_achievements
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "user_achievements_insert_self" ON public.user_achievements
  FOR INSERT WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "daily_activity_own" ON public.daily_activity
  FOR ALL USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- Friendships
CREATE POLICY "friendships_participants" ON public.friendships
  FOR SELECT USING (auth.uid() = requester_id OR auth.uid() = addressee_id OR public.is_admin());
CREATE POLICY "friendships_insert_requester" ON public.friendships
  FOR INSERT WITH CHECK (auth.uid() = requester_id);
CREATE POLICY "friendships_update_participants" ON public.friendships
  FOR UPDATE USING (auth.uid() = requester_id OR auth.uid() = addressee_id OR public.is_admin());
CREATE POLICY "friendships_delete_participants" ON public.friendships
  FOR DELETE USING (auth.uid() = requester_id OR auth.uid() = addressee_id OR public.is_admin());

-- Subscriptions: user can read own; only admin/service role modifies
CREATE POLICY "subscriptions_read_own" ON public.subscriptions
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "subscriptions_admin_write" ON public.subscriptions
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Notifications
CREATE POLICY "notifications_own" ON public.notifications
  FOR ALL USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- Moderation reports
CREATE POLICY "reports_create_and_own" ON public.moderation_reports
  FOR INSERT WITH CHECK (auth.uid() = reporter_id);
CREATE POLICY "reports_read_own_or_admin" ON public.moderation_reports
  FOR SELECT USING (auth.uid() = reporter_id OR public.is_admin());
CREATE POLICY "reports_admin_update" ON public.moderation_reports
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Leaderboard settings
CREATE POLICY "leaderboard_settings_read" ON public.leaderboard_settings FOR SELECT USING (TRUE);
CREATE POLICY "leaderboard_settings_admin_write" ON public.leaderboard_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Supabase Storage Bucket for lesson audio & pronunciation recordings
INSERT INTO storage.buckets (id, name, public)
VALUES ('lingora-audio', 'lingora-audio', FALSE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "audio_bucket_read_authenticated" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'lingora-audio');

CREATE POLICY "audio_bucket_upload_own" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (
    bucket_id = 'lingora-audio' AND (storage.foldername(name))[1] = auth.uid()::text
  );
