-- ============================================================
-- NullResult — Supabase PostgreSQL Schema (Run in SQL Editor)
-- ============================================================
-- Open Supabase Dashboard -> SQL Editor -> New Query -> Paste & Run!
-- Stores verified, SHA-256 stamped negative-result Anti-Papers.
-- ============================================================

create table if not exists public.null_results (
  id text primary key,
  sha256 text not null unique,
  title text not null,
  domain text not null,
  verdict text not null,
  rigor_score integer not null check (rigor_score between 0 and 100),
  severity_score integer not null check (severity_score between 0 and 100),
  author_name text not null default 'Anonymous Researcher',
  source_type text not null default 'notes',
  record_json jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_null_results_domain on public.null_results (domain);
create index if not exists idx_null_results_verdict on public.null_results (verdict);
create index if not exists idx_null_results_created_at on public.null_results (created_at desc);

-- Enable Row Level Security (public open-science archive policies)
alter table public.null_results enable row level security;

drop policy if exists "Public read null_results" on public.null_results;
create policy "Public read null_results"
  on public.null_results
  for select
  using (true);

drop policy if exists "Public insert null_results" on public.null_results;
create policy "Public insert null_results"
  on public.null_results
  for insert
  with check (true);
