-- Admin changes now need the admin role AND a two-step sign-in (aal2),
-- so a stolen password alone cannot change the catalog, even through the API directly.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create function private.is_admin() returns boolean
language sql stable set search_path = '' as $$
  select coalesce(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin' and (auth.jwt() ->> 'aal') = 'aal2',
    false
  );
$$;
revoke execute on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

-- Products
drop policy "Signed-in users read published products, admin reads all" on public.products;
create policy "Signed-in users read published products, admin reads all" on public.products
for select to authenticated using (published or (select private.is_admin()));

drop policy "Admin adds products" on public.products;
create policy "Admin adds products" on public.products
for insert to authenticated with check ((select private.is_admin()));

drop policy "Admin edits products" on public.products;
create policy "Admin edits products" on public.products
for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy "Admin deletes products" on public.products;
create policy "Admin deletes products" on public.products
for delete to authenticated using ((select private.is_admin()));

-- Categories
drop policy "Admin adds categories" on public.categories;
create policy "Admin adds categories" on public.categories
for insert to authenticated with check ((select private.is_admin()));

drop policy "Admin edits categories" on public.categories;
create policy "Admin edits categories" on public.categories
for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy "Admin deletes categories" on public.categories;
create policy "Admin deletes categories" on public.categories
for delete to authenticated using ((select private.is_admin()));

-- Public photos
drop policy "Admin lists product photos" on storage.objects;
create policy "Admin lists product photos" on storage.objects
for select to authenticated using (bucket_id = 'product-images' and (select private.is_admin()));

drop policy "Admin uploads product photos" on storage.objects;
create policy "Admin uploads product photos" on storage.objects
for insert to authenticated with check (bucket_id = 'product-images' and (select private.is_admin()));

drop policy "Admin replaces product photos" on storage.objects;
create policy "Admin replaces product photos" on storage.objects
for update to authenticated
using (bucket_id = 'product-images' and (select private.is_admin()))
with check (bucket_id = 'product-images' and (select private.is_admin()));

drop policy "Admin deletes product photos" on storage.objects;
create policy "Admin deletes product photos" on storage.objects
for delete to authenticated using (bucket_id = 'product-images' and (select private.is_admin()));

-- Original uploads wait here, private, until the server turns them into WebP and deletes them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photo-uploads', 'photo-uploads', false, 20971520, array['image/jpeg', 'image/png', 'image/webp']);

create policy "Admin reads photo uploads" on storage.objects
for select to authenticated using (bucket_id = 'photo-uploads' and (select private.is_admin()));

create policy "Admin adds photo uploads" on storage.objects
for insert to authenticated with check (bucket_id = 'photo-uploads' and (select private.is_admin()));

create policy "Admin deletes photo uploads" on storage.objects
for delete to authenticated using (bucket_id = 'photo-uploads' and (select private.is_admin()));
