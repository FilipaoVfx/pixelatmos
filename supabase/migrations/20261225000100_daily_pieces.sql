-- One row per piece made by the wallpaper factory: three per cycle, one of each theme.
-- Visitors read what is not hidden. Only the daily-publish function writes.
create table if not exists public.daily_pieces (
  slug text primary key,
  theme text not null check (theme in ('cosmos', 'gems', 'betta')),
  cycle text not null,
  name text not null,
  kind text not null,
  summary text not null,
  about jsonb not null,
  facts jsonb not null,
  accent text not null,
  player text not null,
  recipe jsonb not null,
  seo jsonb not null, -- title, description, subject, keywords, concepts, faqs
  poster text not null,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  -- Set only when a person picks the piece and writes about it. The rest stay noindex.
  featured_at timestamptz,
  featured_note text,
  check ((featured_at is null) = (featured_note is null)),
  unique (cycle, theme)
);
create index if not exists daily_pieces_recent on public.daily_pieces (created_at desc) where not hidden;
alter table public.daily_pieces enable row level security;
revoke all on public.daily_pieces from anon, authenticated;
grant select on public.daily_pieces to anon, authenticated;
create policy "Visible daily pieces are public" on public.daily_pieces for select to anon, authenticated using (not hidden);
