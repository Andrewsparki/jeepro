# Jee Pro

A Next.js application for a study platform and learning dashboard.

## Prerequisites

- Node.js 20+
- npm
- A Supabase project with environment variables configured

## Local setup

1. Copy the example environment file:
   ```bash
   cp .env.example .env.local
   ```
2. Fill in your Supabase credentials.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the app:
   ```bash
   npm run dev
   ```

## Useful commands

```bash
npm run dev
npm run dev:host
npm run build
npm run lint
npm test
npm run typecheck
npm run check
```

## CI

GitHub Actions runs type checking, the test suite, and the production build.

For a fresh Supabase project, follow the [database setup](docs/database.md#fresh-database-setup). In production, set `NEXT_PUBLIC_SITE_URL` to the public origin and allow the same origin's `/api/auth/callback` in the Supabase Auth redirect settings.

## Notes

- ESLint still reports existing React hook and type violations.
