INSERT INTO public.app_updates (
  id, title, description, category, status, icon_name, link_url, link_label
)
VALUES (
  '10000000-0000-0000-0000-000000000010',
  'A new Settings workspace',
  'Find a setting by keyword, browse categories on any screen size, and open shared links directly to the right section.',
  'Improvement', 'Live', 'Sparkles', '/dashboard/settings', 'Open Settings'
)
ON CONFLICT (id) DO NOTHING;
