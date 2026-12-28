-- Duo Fit — déjà appliqué sur le projet Supabase « Kioku » (même compte de connexion).
-- Une ligne JSON par utilisateur. Ne touche pas aux tables kioku_*.
create table if not exists public.duofit_state (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.duofit_state enable row level security;
drop policy if exists "duofit_select_own" on public.duofit_state;
drop policy if exists "duofit_insert_own" on public.duofit_state;
drop policy if exists "duofit_update_own" on public.duofit_state;
create policy "duofit_select_own" on public.duofit_state for select using ((select auth.uid()) = user_id);
create policy "duofit_insert_own" on public.duofit_state for insert with check ((select auth.uid()) = user_id);
create policy "duofit_update_own" on public.duofit_state for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);


-- v1.5 · Duo : relier deux comptes (lecture seule du journal de l'autre)
create table if not exists public.duofit_duo (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null default auth.uid() references auth.users (id) on delete cascade,
  user_b uuid references auth.users (id) on delete cascade,
  code text not null unique,
  created_at timestamptz not null default now()
);
create index if not exists duofit_duo_a on public.duofit_duo (user_a);
create index if not exists duofit_duo_b on public.duofit_duo (user_b);
alter table public.duofit_duo enable row level security;
create policy "duofit_duo_select" on public.duofit_duo for select to authenticated using ((select auth.uid()) = user_a or (select auth.uid()) = user_b);
create policy "duofit_duo_insert" on public.duofit_duo for insert to authenticated with check ((select auth.uid()) = user_a and user_b is null);
create policy "duofit_duo_delete" on public.duofit_duo for delete to authenticated using ((select auth.uid()) = user_a or (select auth.uid()) = user_b);
-- duofit_join(p_code) : security definer, rejoint un duo par code (voir migration duofit_duo_link)
create policy "duofit_select_partner" on public.duofit_state for select to authenticated
  using (exists (select 1 from public.duofit_duo d where d.user_b is not null
    and ((d.user_a = (select auth.uid()) and d.user_b = duofit_state.user_id) or (d.user_b = (select auth.uid()) and d.user_a = duofit_state.user_id))));


-- v1.9 · Notifications push (appliqué : migrations duofit_push_notifications + duofit_push_cron)
create table if not exists public.duofit_push (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  sub jsonb not null,
  tz text not null default 'Europe/Paris',
  remind text not null default '20:30' check (remind ~ '^[0-2][0-9]:[0-5][0-9]$'),
  prefs jsonb not null default '{"evening":true,"partner":true,"social":true,"sunday":true}',
  last_evening date, last_sunday date,
  updated_at timestamptz not null default now()
);
alter table public.duofit_push enable row level security;
create policy "duofit_push_select_own" on public.duofit_push for select to authenticated using ((select auth.uid()) = user_id);
create policy "duofit_push_insert_own" on public.duofit_push for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "duofit_push_update_own" on public.duofit_push for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "duofit_push_delete_own" on public.duofit_push for delete to authenticated using ((select auth.uid()) = user_id);
-- Clés VAPID générées par la fonction (clé privée jamais exposée) ; service role uniquement
create table if not exists public.duofit_vapid (id int primary key default 1 check (id = 1), pub text not null, jwk jsonb not null, cron_token text not null, created_at timestamptz not null default now());
alter table public.duofit_vapid enable row level security;
create table if not exists public.duofit_push_rate (user_id uuid primary key references auth.users (id) on delete cascade, day date not null, n int not null default 0);
alter table public.duofit_push_rate enable row level security;
create extension if not exists pg_net;
create extension if not exists pg_cron;
select cron.schedule('duofit-push-rappels', '*/10 * * * *', $$select net.http_post(url:='https://ecysgvdnixjazegsxkoe.supabase.co/functions/v1/duofit-push', body:='{"mode":"cron"}'::jsonb, headers:=jsonb_build_object('Content-Type','application/json','x-cron',(select cron_token from public.duofit_vapid where id=1)))$$);


-- v1.19 · Une seule notification par séance du binôme : jour de la dernière séance annoncée (À APPLIQUER avant de déployer duofit-push)
alter table public.duofit_push add column if not exists last_partner date;
