CREATE TABLE IF NOT EXISTS public.analytics_events (
  id text PRIMARY KEY,
  received_at timestamptz NOT NULL DEFAULT now(),
  user_pseudonym text,
  event jsonb NOT NULL
);

ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.analytics_events FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.analytics_events TO service_role;

CREATE INDEX IF NOT EXISTS analytics_events_received_at_idx
  ON public.analytics_events (received_at DESC, id);
CREATE INDEX IF NOT EXISTS analytics_events_pseudonym_idx
  ON public.analytics_events (user_pseudonym, received_at DESC, id);

CREATE OR REPLACE FUNCTION public.prune_analytics_events()
RETURNS void
LANGUAGE sql
SET search_path = ''
AS $$
  DELETE FROM public.analytics_events WHERE received_at < now() - interval '30 days';
$$;

REVOKE ALL ON FUNCTION public.prune_analytics_events() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.prune_analytics_events() TO service_role;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule('jeepro-prune-analytics', '17 3 * * *', 'SELECT public.prune_analytics_events()');
  END IF;
END
$$;
