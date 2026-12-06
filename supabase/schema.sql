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
