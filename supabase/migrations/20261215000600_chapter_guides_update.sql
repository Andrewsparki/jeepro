INSERT INTO public.app_updates (id, title, description, category, status, icon_name, link_url, link_label)
VALUES (
  '10000000-0000-0000-0000-000000000015',
  'Study guides across all JEE chapters',
  'Every JEE chapter now has an introductory reference, worked example and recall prompt. Study also links to official past-paper sources and opens the AI tutor with chapter context.',
  'Feature', 'Live', 'Sparkles', '/dashboard/study', 'Open Study'
)
ON CONFLICT (id) DO NOTHING;
