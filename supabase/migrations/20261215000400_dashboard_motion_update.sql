INSERT INTO public.app_updates (id, title, description, category, status, icon_name, link_url, link_label)
VALUES (
  '10000000-0000-0000-0000-000000000013',
  'Dashboard and motion controls',
  'Resume a chapter, see recent sessions with clearer activity labels, and choose Fade, Rise or Off for page transitions in Settings.',
  'Improvement', 'Live', 'Sparkles', '/dashboard/settings?tab=performance#settings-panel', 'Open Motion settings'
)
ON CONFLICT (id) DO NOTHING;
