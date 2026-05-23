-- Marrow — migration: tongue photos.
-- Paste this into the Supabase SQL editor and run once
-- (in addition to schema.sql, which you've already run).

-- 1. Add a column on entries to store the photo's public URL
alter table public.entries
  add column if not exists tongue_photo_url text;

-- 2. Create a storage bucket for tongue photos.
--    "public" = true means the URLs are unguessable but publicly readable
--    (we still gate writes by RLS below — only the owner can put files
--    into their own user_id/ folder).
insert into storage.buckets (id, name, public)
  values ('tongue', 'tongue', true)
  on conflict (id) do nothing;

-- 3. RLS for storage.objects on the 'tongue' bucket.
--    Path convention: <user_id>/<date>-<timestamp>.<ext>
--    so storage.foldername(name)[1] gives the user_id segment.
drop policy if exists tongue_owner_insert on storage.objects;
drop policy if exists tongue_owner_update on storage.objects;
drop policy if exists tongue_owner_delete on storage.objects;
drop policy if exists tongue_public_read  on storage.objects;

create policy tongue_owner_insert on storage.objects
  for insert
  with check (
    bucket_id = 'tongue'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy tongue_owner_update on storage.objects
  for update
  using (
    bucket_id = 'tongue'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy tongue_owner_delete on storage.objects
  for delete
  using (
    bucket_id = 'tongue'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy tongue_public_read on storage.objects
  for select
  using (bucket_id = 'tongue');
