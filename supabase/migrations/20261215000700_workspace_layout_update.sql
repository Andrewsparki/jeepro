INSERT INTO public.app_updates (id, title, description, category, status, icon_name, link_url, link_label)
VALUES (
  '10000000-0000-0000-0000-000000000016',
  'More room to study',
  'Study in a single-column workspace with a simpler chapter outline. Chapters and tools open on demand, and Formula Sheet filters stay collapsed until you need them.',
  'Improvement', 'Live', 'Sparkles', '/dashboard/study', 'Open Study'
)
ON CONFLICT (id) DO NOTHING;
