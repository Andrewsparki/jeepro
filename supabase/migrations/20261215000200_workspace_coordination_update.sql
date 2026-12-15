INSERT INTO public.app_updates (
  id, title, description, category, status, icon_name, link_url, link_label
)
VALUES (
  '10000000-0000-0000-0000-000000000011',
  'Study tools stay in sync',
  'Planner edits refresh your dashboard, recent sessions point back to the right chapter, and Focus uses the same timer when you switch pages.',
  'Improvement', 'Live', 'Sparkles', '/dashboard', 'Open dashboard'
)
ON CONFLICT (id) DO NOTHING;
