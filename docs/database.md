# Database Architecture

## Fresh database setup

Apply `supabase/schema.sql` as the base schema, then apply the SQL in `supabase/migrations` in version order. The numbered migrations expect the UUID-based subject, chapter, topic, and session tables from the base schema. The standalone `supabase/002_migration.sql` was a one-time experiment with text identifiers and drops those tables. Keep it out of the setup sequence.

The current migrations own the syllabus seed. The standalone `supabase/seed.sql` is legacy and also declares the original tables and policies.

Server-side analytics and the AI assistant's quota both use `SUPABASE_SERVICE_ROLE_KEY`. Use a stable `ANALYTICS_PSEUDONYM_KEY` to retain consistent analytics identifiers across service-role key rotations. The analytics migration installs a daily 30-day cleanup when the database has `pg_cron`. On other deployments, schedule `public.prune_analytics_events()` through the database's scheduler.

## Supabase PostgreSQL Schema

### `profiles` Table
Stores extended user data that isn't handled by Supabase Auth (`auth.users`).

**Columns:**
- `id` (uuid, PK, references `auth.users.id`)
- `full_name` (text)
- `email` (text)
- `phone` (text, optional)
- `avatar_url` (text, optional)
- `target_year` (integer, optional)
- `target_exam` (text: "JEE_MAIN", "JEE_ADVANCED", "BOTH")
- `created_at` (timestamptz)
- `updated_at` (timestamptz)

### Row Level Security (RLS)
- **Profiles**: Users can only select and update their own rows `(auth.uid() = id)`.

*(More tables will be added here as features like Study, Analytics, and Planner are built).*
