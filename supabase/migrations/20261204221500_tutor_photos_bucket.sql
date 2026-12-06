insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tutor-photos', 'tutor-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = true,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Public read tutor photos" on storage.objects;
create policy "Public read tutor photos"
on storage.objects
for select
to public
using (bucket_id = 'tutor-photos');

drop policy if exists "Authenticated upload tutor photos" on storage.objects;
create policy "Authenticated upload tutor photos"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'tutor-photos'
  and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp')
  and coalesce((metadata->>'size')::bigint, 0) <= 5242880
);

drop policy if exists "Authenticated delete tutor photos" on storage.objects;
create policy "Authenticated delete tutor photos"
on storage.objects
for delete
to authenticated
using (bucket_id = 'tutor-photos');
