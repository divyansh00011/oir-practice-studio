-- SSB Practice Studio: apply to a dedicated Supabase project.
-- Per-user private completed-session storage. No public read/write.
begin;
create table if not exists public.studio_records (
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('oir','practice','summary','profile')),
  record_id text not null check (length(record_id) between 1 and 200),
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 1048576),
  updated_at timestamptz not null default now(),
  primary key (user_id,kind,record_id)
);
alter table public.studio_records enable row level security;
revoke all on table public.studio_records from anon, public;
grant select, insert, update, delete on table public.studio_records to authenticated;
drop policy if exists studio_read_own on public.studio_records;
create policy studio_read_own on public.studio_records for select to authenticated using ((select auth.uid())=user_id);
drop policy if exists studio_insert_own on public.studio_records;
create policy studio_insert_own on public.studio_records for insert to authenticated with check ((select auth.uid())=user_id);
drop policy if exists studio_update_own on public.studio_records;
create policy studio_update_own on public.studio_records for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
drop policy if exists studio_delete_own on public.studio_records;
create policy studio_delete_own on public.studio_records for delete to authenticated using ((select auth.uid())=user_id);
commit;
