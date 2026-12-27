-- Çoğunluk Yazar · oylama tablosu
-- Supabase → SQL Editor → New query → bu dosyanın tamamını yapıştır → Run

create table if not exists public.votes (
  id          bigint generated always as identity primary key,
  series      text        not null check (char_length(series) between 1 and 40),
  episode     int         not null check (episode between 1 and 999),
  choice      text        not null check (char_length(choice) between 1 and 24),
  voter       uuid        not null,
  created_at  timestamptz not null default now(),
  unique (series, episode, voter)          -- aynı cihaz aynı bölümde bir kez oy verir
);

alter table public.votes enable row level security;
grant insert on table public.votes to anon;

-- Ziyaretçiler sadece oy EKLEYEBİLİR; tabloyu okuyamaz, silemez, değiştiremez.
drop policy if exists "herkes oy ekleyebilir" on public.votes;
create policy "herkes oy ekleyebilir" on public.votes
  for insert to anon with check (true);

-- Sonuçlar bu fonksiyonla okunur: sadece seçenek başına toplam sayı döner, kimin ne verdiği görünmez.
create or replace function public.vote_counts(s text, ep int)
returns table (choice text, n bigint)
language sql
security definer
set search_path = public
as $$
  select v.choice, count(*)::bigint
  from public.votes v
  where v.series = s and v.episode = ep
  group by v.choice;
$$;

revoke all on function public.vote_counts(text, int) from public;
grant execute on function public.vote_counts(text, int) to anon, authenticated;
