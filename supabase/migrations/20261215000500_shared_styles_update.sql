INSERT INTO public.app_updates (id, title, description, category, status, icon_name, link_url, link_label)
VALUES (
  '10000000-0000-0000-0000-000000000014',
  'Consistent workspace styling',
  'The dashboard and main study pages now share a typography scale and card styles. Common buttons, inputs and dialogs use the active theme’s colors.',
  'Improvement', 'Live', 'Sparkles', '/dashboard', 'Open dashboard'
)
ON CONFLICT (id) DO NOTHING;
