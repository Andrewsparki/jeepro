INSERT INTO public.app_updates (id, title, description, category, status, icon_name, link_url, link_label)
VALUES (
  '10000000-0000-0000-0000-000000000012',
  'A redesigned study dashboard',
  'Resume your chapter, check subject mastery, and see today’s schedule and missions in one workspace.',
  'Improvement', 'Live', 'Sparkles', '/dashboard', 'Open dashboard'
)
ON CONFLICT (id) DO NOTHING;
