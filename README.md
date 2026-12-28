# RIP Resolution

**Know when you’ll quit.**

Type your 2027 New Year resolution, get a tombstone with the date you’ll quit, and share it with friends so they can bet on whether you’ll make it.

## Stack

- Vite, React 19, TypeScript, Tailwind CSS v4
- HTML5 Canvas API (tombstone + 1080×1920 PNG poster export)
- Supabase (`bets` table with RLS)
- Vercel

## Development

```bash
npm install
npm run dev
```

```bash
npm run typecheck
npm run build
```

## Supabase (optional betting)

Betting stays hidden automatically until Supabase is configured.

1. Run [supabase/schema.sql](./supabase/schema.sql) in your Supabase SQL Editor.
2. Copy `.env.example` to `.env.local` and set:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-publishable-or-anon-key
   ```
3. Restart `npm run dev`.

## Deploy

Import the repo in Vercel (framework preset: **Vite**) and optionally add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Environment Variables.
