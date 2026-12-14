DROP POLICY IF EXISTS "Users can manage own rate limits" ON public.ai_rate_limits;
REVOKE ALL ON public.ai_rate_limits FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.check_and_increment_ai_rate_limit(
  p_user_id uuid,
  p_max_requests integer DEFAULT 10,
  p_window_seconds integer DEFAULT 60
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_now timestamptz := timezone('utc'::text, now());
  v_record public.ai_rate_limits;
  v_reset_at timestamptz;
BEGIN
  INSERT INTO public.ai_rate_limits (user_id, action, window_start, request_count)
  VALUES (p_user_id, 'ai_assistant', v_now, 0)
  ON CONFLICT (user_id, action) DO NOTHING;

  SELECT * INTO STRICT v_record
  FROM public.ai_rate_limits
  WHERE user_id = p_user_id AND action = 'ai_assistant'
  FOR UPDATE;

  -- Check if current window has expired
  IF v_now >= (v_record.window_start + (p_window_seconds || ' seconds')::interval) THEN
    -- Reset window
    UPDATE public.ai_rate_limits
    SET window_start = v_now,
        request_count = 1
    WHERE user_id = p_user_id AND action = 'ai_assistant';

    RETURN jsonb_build_object(
      'allowed', true,
      'remaining', p_max_requests - 1,
      'reset_at', v_now + (p_window_seconds || ' seconds')::interval,
      'retry_after_seconds', 0
    );
  END IF;

  -- Window is still active
  v_reset_at := v_record.window_start + (p_window_seconds || ' seconds')::interval;

  IF v_record.request_count < p_max_requests THEN
    UPDATE public.ai_rate_limits
    SET request_count = v_record.request_count + 1
    WHERE user_id = p_user_id AND action = 'ai_assistant';

    RETURN jsonb_build_object(
      'allowed', true,
      'remaining', p_max_requests - (v_record.request_count + 1),
      'reset_at', v_reset_at,
      'retry_after_seconds', 0
    );
  ELSE
    RETURN jsonb_build_object(
      'allowed', false,
      'remaining', 0,
      'reset_at', v_reset_at,
      'retry_after_seconds', GREATEST(1, EXTRACT(EPOCH FROM (v_reset_at - v_now))::integer)
    );
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.check_and_increment_ai_rate_limit(uuid, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_and_increment_ai_rate_limit(uuid, integer, integer) TO service_role;
