# RIP Resolution

**Know when you’ll quit.**

Type your 2027 New Year resolution, get the deterministic date you’ll quit, and share a marigold-draped tombstone so friends can bet on whether you’ll make it.

- No sign-in
- No LLM or AI calls
- No public feed
- No real money

## Stack

- **Frontend:** Vite, React 19, TypeScript, Tailwind CSS v4
- **Tombstone & PNG poster:** HTML5 Canvas API (1080 × 1920 vertical export)
- **Betting:** Supabase (`bets` table only, with Row Level Security)
- **Hosting:** Vercel

## Project Structure

```text
├── public/favicon.svg
├── supabase/schema.sql          # One-table schema + RLS + Realtime for bets
├── vercel.json
└── src/
    ├── types/grave.ts           # Strict domain types
    ├── data/
    │   ├── questions.ts         # Tap questions, point deltas, length caps
    │   ├── causes.ts            # 7 excuse-only categories × 10 lines each
    │   └── autopsy.ts           # Deterministic plot codes, time of death, timelines, doom meter
    ├── lib/
    │   ├── hash.ts              # Deterministic hash + URL-safe base64 + validation
    │   ├── deathDate.ts         # UTC survival math and grave computation
    │   ├── tombstoneCanvas.ts   # Granite stone, category emblems, marigold garland, diyas, firework, PNG export
    │   ├── share.ts             # Web Share API with PNG download + link copy fallbacks
    │   └── bets.ts              # Lazy-loaded Supabase client, device_id, bet read/insert, Realtime
    ├── hooks/
    │   ├── useGraveRoute.ts     # Hash router (Dig / Grave / Friend)
    │   └── useBets.ts           # Live betting state with graceful hiding when offline
    ├── components/
    │   ├── NightBackdrop.tsx    # Illustrated static New Year's night graveyard panorama
    │   ├── BrandHeader.tsx      # Grenze Gotisch wordmark + tagline
    │   ├── TombstoneCanvas.tsx  # Rise → chisel → single firework sequence (tap to replay)
    │   ├── AutopsyDossier.tsx   # Perforated coroner's report card + decay timeline
    │   ├── DigScreen.tsx        # Screen 1: Nickname, resolution, starter chips, doom risk meter
    │   ├── GraveScreen.tsx      # Screen 2: Tombstone, Share grave, Download, chat dare, autopsy
    │   └── FriendScreen.tsx     # Screen 3: Tombstone, betting card, autopsy, Dig your own
    └── styles/index.css         # Design tokens, grain texture, tactile buttons, dossier ticket
```

## Local Development

```bash
npm install
npm run dev
```

Build and type-check:

```bash
npm run typecheck
npm run build
```

## Connecting Supabase (for Betting)

Betting hides gracefully when Supabase isn't configured or unreachable — graves, links, and PNG exports still work fully.

1. Create a new Supabase project.
2. Open the **SQL Editor** and run [supabase/schema.sql](./supabase/schema.sql).
3. Copy `.env.example` to `.env.local` and set:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-publishable-or-anon-key
   ```
4. Restart `npm run dev` (and add the same env vars in Vercel project settings before deploying).

## Deploying to Vercel

1. Push this repo to GitHub.
2. Import the repo in Vercel (framework preset: **Vite**).
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Environment Variables (optional until ready).
4. Deploy.
