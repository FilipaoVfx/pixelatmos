-- Applied to production on 2026-12-25.
-- Anonymous counters of what people do with each piece. No IP, cookie, user or
-- session is stored: only how many times something happened on a given day.
create table if not exists public.piece_events (
  day date not null,
  piece text not null check (length(piece) between 2 and 90),
  action text not null check (action in ('view','watch','card','fullscreen','copy','still','clip','live','projector','name','camera','upload','record','share','silk','classic')),
  device text not null check (device in ('phone','tablet','computer')),
  country text not null check (country ~ '^[A-Z0-9]{2}$'),
  source text not null check (length(source) <= 12),
  n integer not null default 1 check (n > 0),
  primary key (day, piece, action, device, country, source)
);
alter table public.piece_events enable row level security;
revoke all on public.piece_events from anon, authenticated;

create or replace function public.count_piece_event(p_piece text, p_action text, p_device text, p_country text, p_source text)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if p_piece like 'daily/%' and not exists (select 1 from public.daily_pieces d where d.slug = substr(p_piece, 7)) then return; end if;
  insert into public.piece_events as e (day, piece, action, device, country, source)
  values ((now() at time zone 'America/Bogota')::date, p_piece, p_action, p_device, p_country, p_source)
  on conflict (day, piece, action, device, country, source) do update set n = e.n + 1;
end $$;
revoke all on function public.count_piece_event(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.count_piece_event(text, text, text, text, text) to service_role;

-- Everything the Telegram report needs for a range of days, in one answer.
create or replace function public.piece_report(p_from date, p_to date)
returns jsonb language sql stable security invoker set search_path = '' as $$
  with e as (select * from public.piece_events where day between p_from and p_to),
  act as (select piece, jsonb_object_agg(action, n) a from (select piece, action, sum(n) n from e group by 1, 2) x group by 1),
  src as (select piece, jsonb_object_agg(source, n) a from (select piece, source, sum(n) n from e where action = 'view' group by 1, 2) x group by 1),
  cou as (select piece, jsonb_object_agg(country, n) a from (select piece, country, sum(n) n from e where action = 'view' group by 1, 2) x group by 1),
  dev as (select piece, jsonb_object_agg(device, n) a from (select piece, device, sum(n) n from e where action = 'view' group by 1, 2) x group by 1)
  select jsonb_build_object(
    'from', p_from, 'to', p_to,
    'since', (select min(day) from public.piece_events),
    'pieces', coalesce((select jsonb_agg(jsonb_build_object('piece', act.piece, 'name', d.name, 'theme', d.theme, 'actions', act.a, 'sources', coalesce(src.a, '{}'), 'countries', coalesce(cou.a, '{}'), 'devices', coalesce(dev.a, '{}')))
      from act left join src using (piece) left join cou using (piece) left join dev using (piece)
      left join public.daily_pieces d on act.piece = 'daily/' || d.slug), '[]'),
    'before', coalesce((select jsonb_object_agg(action, n) from (select action, sum(n) n from public.piece_events where day between p_from - (p_to - p_from + 1) and p_from - 1 group by 1) b), '{}')
  )
$$;
revoke all on function public.piece_report(date, date) from public, anon, authenticated;
grant execute on function public.piece_report(date, date) to service_role;
