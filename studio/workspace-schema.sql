-- Private workspace migration. Run on the dedicated Studio Supabase project.
-- Do not enable the website config until policy checks and real two-user tests pass.
begin;
create table if not exists public.studio_workspace_items (
 user_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check (kind in ('file','paper','attempt','link')),
 item_id text not null check (item_id ~ '^[0-9a-f]{64}$'),
 title text not null check (length(title) between 1 and 240),
 category text not null default 'Personal' check (length(category) <= 100),
 mime text not null check (mime in ('application/pdf','image/jpeg','image/png','image/webp','application/json','text/plain')),
 byte_size bigint not null check (byte_size between 1 and 52428800),
 created_at timestamptz not null default now(),
 primary key (user_id,kind,item_id)
);
alter table public.studio_workspace_items enable row level security;
revoke all on public.studio_workspace_items from anon, public;
grant select,insert,update,delete on public.studio_workspace_items to authenticated;
drop policy if exists workspace_owner_select on public.studio_workspace_items;
create policy workspace_owner_select on public.studio_workspace_items for select to authenticated using ((select auth.uid())=user_id);
drop policy if exists workspace_owner_insert on public.studio_workspace_items;
create policy workspace_owner_insert on public.studio_workspace_items for insert to authenticated with check ((select auth.uid())=user_id);
drop policy if exists workspace_owner_update on public.studio_workspace_items;
create policy workspace_owner_update on public.studio_workspace_items for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
drop policy if exists workspace_owner_delete on public.studio_workspace_items;
create policy workspace_owner_delete on public.studio_workspace_items for delete to authenticated using ((select auth.uid())=user_id);
drop policy if exists workspace_owner_guard on public.studio_workspace_items;
create policy workspace_owner_guard on public.studio_workspace_items as restrictive for all to public using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('studio-workspace-private','studio-workspace-private',false,52428800,array['application/pdf','image/jpeg','image/png','image/webp','application/json','text/plain'])
on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
-- Restrictive guard also prevents a pre-existing overly broad permissive policy
-- from opening this bucket. Policies for other buckets remain unchanged.
drop policy if exists workspace_storage_guard on storage.objects;
create policy workspace_storage_guard on storage.objects as restrictive for all to public
 using (bucket_id <> 'studio-workspace-private' or ((select auth.uid())::text=(storage.foldername(name))[1] and (storage.foldername(name))[2] in ('file','paper','attempt','link') and array_length(storage.foldername(name),1)=2 and storage.filename(name) ~ '^[0-9a-f]{64}$'))
 with check (bucket_id <> 'studio-workspace-private' or ((select auth.uid())::text=(storage.foldername(name))[1] and (storage.foldername(name))[2] in ('file','paper','attempt','link') and array_length(storage.foldername(name),1)=2 and storage.filename(name) ~ '^[0-9a-f]{64}$'));
drop policy if exists workspace_storage_own on storage.objects;
create policy workspace_storage_own on storage.objects for all to authenticated
 using (bucket_id='studio-workspace-private' and (select auth.uid())::text=(storage.foldername(name))[1])
 with check (bucket_id='studio-workspace-private' and (select auth.uid())::text=(storage.foldername(name))[1]);
commit;
