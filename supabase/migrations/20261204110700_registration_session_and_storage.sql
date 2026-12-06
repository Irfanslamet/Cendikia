alter table public.registrations
  add column if not exists preferred_session varchar(20);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('payment-proofs', 'payment-proofs', false, 5242880, array['image/jpeg', 'image/png'])
on conflict (id) do update
set public = false,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png'];

drop policy if exists "Public upload payment proofs" on storage.objects;
create policy "Public upload payment proofs"
on storage.objects
for insert
to anon, authenticated
with check (
  bucket_id = 'payment-proofs'
  and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png')
  and coalesce((metadata->>'size')::bigint, 0) <= 5242880
);

drop policy if exists "Authenticated read payment proofs" on storage.objects;
create policy "Authenticated read payment proofs"
on storage.objects
for select
to authenticated
using (bucket_id = 'payment-proofs');

drop policy if exists "Authenticated delete payment proofs" on storage.objects;
create policy "Authenticated delete payment proofs"
on storage.objects
for delete
to authenticated
using (bucket_id = 'payment-proofs');
