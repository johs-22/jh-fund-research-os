# JH Fund Research OS - Routine Connected Version

This version replaces browser-only localStorage with a server API + Supabase database.

## What changed
- Frontend calls `/api/run-team` instead of calling Anthropic directly.
- API key is kept server-side.
- Results are saved to Supabase `team_logs`.
- App loads logs from `/api/logs`.
- Vercel Cron can trigger routines automatically through `/api/cron-run`.

## Setup
1. Create a Supabase project.
2. Run `supabase_schema.sql` in Supabase SQL Editor.
3. Deploy to Vercel.
4. Add environment variables from `.env.example`.
5. Run locally with `npm install && npm run dev`.

## Important
ChatGPT Tasks cannot directly write into a user's browser localStorage. This version solves that by saving routine outputs in a real database.
