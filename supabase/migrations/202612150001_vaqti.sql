begin;
create table public.vaqti_admin (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.vaqti_admin enable row level security;
revoke all on public.vaqti_admin from anon, authenticated;
create function public.vaqti_is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.vaqti_admin where user_id = (select auth.uid())) $$;
revoke all on function public.vaqti_is_admin() from public;
grant execute on function public.vaqti_is_admin() to authenticated;
create table public.vaqti_video (
  id uuid primary key default gen_random_uuid(),
  type text not null check(type in ('native','youtube')),
  source text not null,
  full_url text check(full_url is null or full_url ~ '^https://[^[:space:]]+$'),
  title text not null check(length(btrim(title)) between 1 and 160),
  category text not null check(category in ('official','stories','growth')),
  description text not null default '' check(length(description)<=2000),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  check((type='native' and source ~ '^https://[^[:space:]]+$') or
        (type='youtube' and source ~ '^[A-Za-z0-9_-]{11}$'))
);
create table public.vaqti_settings (
  id integer primary key check(id=1),
  ads_enabled boolean not null default false,
  ad_interval integer not null default 10 check(ad_interval between 5 and 100),
  sponsor_text text not null default '' check(length(sponsor_text)<=180),
  friday_text text not null default '' check(length(friday_text)<=300),
  daily_text text not null default '' check(length(daily_text)<=300),
  cache_epoch bigint not null default 0
);
insert into public.vaqti_settings(id) values(1);
create table public.vaqti_presence (
  user_id uuid primary key references auth.users(id) on delete cascade,
  last_seen timestamptz not null default now()
);
create index vaqti_presence_last_seen on public.vaqti_presence(last_seen);
alter table public.vaqti_video enable row level security;
alter table public.vaqti_settings enable row level security;
alter table public.vaqti_presence enable row level security;
revoke all on public.vaqti_video, public.vaqti_settings, public.vaqti_presence from anon, authenticated;
grant select on public.vaqti_settings to anon, authenticated;
grant select on public.vaqti_video to authenticated;
create view public.vaqti_published_video with (security_barrier=true) as
  select * from public.vaqti_video where published;
revoke all on public.vaqti_published_video from public;
grant select on public.vaqti_published_video to anon, authenticated;
grant insert, update, delete on public.vaqti_video to authenticated;
grant update on public.vaqti_settings to authenticated;
create policy vaqti_public_video on public.vaqti_video for select using(published);
create policy vaqti_admin_video on public.vaqti_video for all to authenticated
  using((select public.vaqti_is_admin())) with check((select public.vaqti_is_admin()));
create policy vaqti_public_settings on public.vaqti_settings for select using(true);
create policy vaqti_admin_settings on public.vaqti_settings for update to authenticated
  using((select public.vaqti_is_admin())) with check((select public.vaqti_is_admin()));
create function public.vaqti_ping() returns void language sql security definer set search_path = ''
as $$
  insert into public.vaqti_presence(user_id,last_seen)
  select auth.uid(), now() where auth.uid() is not null
  on conflict(user_id) do update set last_seen=excluded.last_seen
    where public.vaqti_presence.last_seen < now() - interval '40 seconds';
$$;
create function public.vaqti_stats() returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.vaqti_is_admin() then raise insufficient_privilege; end if;
  return (select jsonb_build_object('total',count(*),'online',count(*) filter
    (where last_seen>=now()-interval '3 minutes')) from public.vaqti_presence);
end;
$$;
revoke all on function public.vaqti_ping(), public.vaqti_stats() from public;
grant execute on function public.vaqti_ping(), public.vaqti_stats() to authenticated;
commit;
