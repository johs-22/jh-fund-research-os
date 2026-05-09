create table if not exists public.team_logs (
  id uuid primary key default gen_random_uuid(),
  date text not null,
  team_id text not null,
  team_name text not null,
  title text,
  content text,
  searches jsonb default '[]'::jsonb,
  tags text[] default '{}',
  status text default 'done',
  created_at timestamptz default now(),
  unique(date, team_id)
);

alter table public.team_logs enable row level security;

-- For early MVP only. Tighten this later before public launch.
create policy "Allow read team logs" on public.team_logs for select using (true);
