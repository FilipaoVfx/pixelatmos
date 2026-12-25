-- Applied to production on 2026-12-24.
-- Only /api/decode uses these tables, with the service role key (which bypasses RLS).
-- No policies on purpose: the public anon key must not reach them. The policies in
-- 20260331195844_analysis_feature.sql say "for service roles" but apply to everyone.
drop policy if exists "Enable all for service roles on usage_windows" on public.usage_windows;
drop policy if exists "Enable all for service roles on analysis_jobs" on public.analysis_jobs;
drop policy if exists "Enable all for service roles on image_cache" on public.image_cache;
alter table public.image_cache enable row level security;
alter table public.usage_windows enable row level security;
alter table public.analysis_jobs enable row level security;
revoke all on public.image_cache, public.usage_windows, public.analysis_jobs from anon, authenticated;
