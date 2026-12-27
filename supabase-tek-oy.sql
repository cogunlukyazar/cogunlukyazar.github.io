-- Cihaz basina tek oy. supabase-kurulum.sql calistiktan sonra bir kez calistirilir.
create schema if not exists gizli;
revoke all on schema gizli from public, anon, authenticated;
create table if not exists gizli.tuz (deger text not null);
insert into gizli.tuz select gen_random_uuid()::text || gen_random_uuid()::text where not exists (select 1 from gizli.tuz);
alter table public.votes add column if not exists device text;
create unique index if not exists votes_device_tek on public.votes (series, episode, device);
create or replace function gizli.cihaz(d text) returns text
language sql stable security definer set search_path = '' as $$
  select encode(sha256(convert_to((select deger from gizli.tuz limit 1) || '|' || coalesce(h ->> 'cf-connecting-ip', split_part(h ->> 'x-forwarded-for', ',', 1), '') || '|' || coalesce(left(d, 300), ''), 'UTF8')), 'hex')
  from (select coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json as h) x;
$$;
create or replace function public.my_vote(s text, ep int, v uuid, d text) returns text
language sql stable security definer set search_path = '' as $$
  select choice from public.votes where series = s and episode = ep and (voter = v or device = gizli.cihaz(d)) order by id limit 1;
$$;
create or replace function public.cast_vote(s text, ep int, c text, v uuid, d text) returns text
language plpgsql security definer set search_path = '' as $$
declare r text;
begin
  r := public.my_vote(s, ep, v, d);
  if r is not null then return r; end if;
  insert into public.votes (series, episode, choice, voter, device) values (s, ep, c, v, gizli.cihaz(d)) on conflict do nothing;
  return public.my_vote(s, ep, v, d);
end;
$$;
revoke all on function gizli.cihaz(text) from public;
revoke all on function public.my_vote(text, int, uuid, text) from public;
revoke all on function public.cast_vote(text, int, text, uuid, text) from public;
grant execute on function public.my_vote(text, int, uuid, text) to anon, authenticated;
grant execute on function public.cast_vote(text, int, text, uuid, text) to anon, authenticated;
revoke insert on table public.votes from anon;
