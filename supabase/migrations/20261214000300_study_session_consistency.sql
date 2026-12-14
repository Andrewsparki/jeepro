CREATE OR REPLACE FUNCTION public.end_study_session_transaction(
  p_user_id uuid,
  p_duration_seconds integer,
  p_started_at timestamptz,
  p_ended_at timestamptz,
  p_chapter_id uuid DEFAULT NULL,
  p_topic_id uuid DEFAULT NULL,
  p_xp_earned integer DEFAULT 0,
  p_activity_type text DEFAULT 'deep_work'
)
RETURNS public.study_sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_session public.study_sessions;
  v_calling_user uuid;
BEGIN
  -- Authenticate caller boundary: ensure calling user matches target or is authenticated
  v_calling_user := auth.uid();
  IF v_calling_user IS NOT NULL AND v_calling_user <> p_user_id THEN
    RAISE EXCEPTION 'Unauthorized: Caller % does not match target user %', v_calling_user, p_user_id;
  END IF;

  -- Validate parameters
  IF p_duration_seconds IS NULL OR p_duration_seconds < 0 THEN
    RAISE EXCEPTION 'Invalid duration_seconds: %', p_duration_seconds;
  END IF;

  IF p_started_at IS NULL OR p_ended_at IS NULL THEN
    RAISE EXCEPTION 'started_at and ended_at timestamps are required';
  END IF;

  -- Serialize retries for the same user and session window without deleting prior rows.
  PERFORM pg_advisory_xact_lock(hashtextextended(
    p_user_id::text || ':' || extract(epoch from p_started_at)::text || ':' || p_duration_seconds::text,
    0
  ));

  -- 1. Idempotency Check: Prevent duplicate inserts for identical session window
  SELECT * INTO v_session
  FROM public.study_sessions
  WHERE user_id = p_user_id
    AND started_at = p_started_at
    AND duration_seconds = p_duration_seconds
  LIMIT 1;

  IF FOUND THEN
    -- Already recorded (e.g. client retried offline sync), return existing row safely
    RETURN v_session;
  END IF;

  -- 2. Insert study session with xp_earned and activity_type
  INSERT INTO public.study_sessions (
    user_id,
    duration_seconds,
    started_at,
    ended_at,
    chapter_id,
    topic_id,
    xp_earned,
    activity_type
  ) VALUES (
    p_user_id,
    p_duration_seconds,
    p_started_at,
    p_ended_at,
    p_chapter_id,
    p_topic_id,
    COALESCE(p_xp_earned, 0),
    COALESCE(p_activity_type, 'deep_work')
  )
  RETURNING * INTO v_session;

  RETURN v_session;
END;
$$;

-- Grant execution permissions
REVOKE ALL ON FUNCTION public.end_study_session_transaction(uuid, integer, timestamptz, timestamptz, uuid, uuid, integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.end_study_session_transaction(uuid, integer, timestamptz, timestamptz, uuid, uuid, integer, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.end_study_session_transaction(uuid, integer, timestamptz, timestamptz, uuid, uuid, integer, text) TO service_role;

CREATE TABLE IF NOT EXISTS public.user_resume_state (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id uuid REFERENCES public.subjects(id) ON DELETE SET NULL,
  chapter_id uuid REFERENCES public.chapters(id) ON DELETE SET NULL,
  section_id uuid REFERENCES public.topics(id) ON DELETE SET NULL,
  activity_type text,
  current_tab text,
  scroll_position double precision NOT NULL DEFAULT 0,
  study_timer_seconds integer NOT NULL DEFAULT 0,
  planner_event_id uuid REFERENCES public.planner_events(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_resume_state ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_resume_state TO authenticated;
GRANT ALL ON public.user_resume_state TO service_role;
DROP POLICY IF EXISTS "User owns resume state" ON public.user_resume_state;
CREATE POLICY "User owns resume state" ON public.user_resume_state
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
