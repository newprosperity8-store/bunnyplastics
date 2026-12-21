-- Product catalog. Visitors read published products; only the admin account can change anything.
-- The admin role lives in app_metadata, which users cannot edit themselves.

create table public.categories (
  id text primary key,
  name text not null,
  intro text not null default '',
  keywords text[] not null default '{}',
  position int not null default 0
);

create table public.products (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category_id text not null references public.categories (id),
  name text not null check (name <> ''),
  code text,
  published boolean not null default false,
  bestseller_rank int,
  position int not null default 0,
  intro text not null default '',
  features text[] not null default '{}',
  colors text[] not null default '{}',
  sizes jsonb not null default '[]' check (jsonb_typeof(sizes) = 'array'),
  images jsonb not null default '[]' check (jsonb_typeof(images) = 'array'),
  main_image text not null default '',
  updated_at timestamptz not null default now()
);

comment on column public.products.id is 'Also the page address: /products/<id>';
comment on column public.products.main_image is 'Empty until a photo is added; pages then show a placeholder';

create index products_category_id_idx on public.products (category_id);

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

create trigger products_set_updated_at before update on public.products
for each row execute function public.set_updated_at();

-- Start from no access, then grant only what each role needs
revoke all on public.categories, public.products from anon, authenticated;
grant select on public.categories, public.products to anon, authenticated;
grant insert, update, delete on public.categories, public.products to authenticated;
grant select, insert, update, delete on public.categories, public.products to service_role;

alter table public.categories enable row level security;
alter table public.products enable row level security;

create policy "Anyone can read categories" on public.categories
for select to anon, authenticated using (true);

create policy "Visitors read published products" on public.products
for select to anon using (published);

create policy "Signed-in users read published products, admin reads all" on public.products
for select to authenticated
using (published or (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin adds products" on public.products
for insert to authenticated
with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin edits products" on public.products
for update to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin deletes products" on public.products
for delete to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin adds categories" on public.categories
for insert to authenticated
with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin edits categories" on public.categories
for update to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin deletes categories" on public.categories
for delete to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Photos. The bucket is public, so visitors load files by address without a policy.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/webp']);

create policy "Admin lists product photos" on storage.objects
for select to authenticated
using (bucket_id = 'product-images' and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin uploads product photos" on storage.objects
for insert to authenticated
with check (bucket_id = 'product-images' and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin replaces product photos" on storage.objects
for update to authenticated
using (bucket_id = 'product-images' and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check (bucket_id = 'product-images' and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin deletes product photos" on storage.objects
for delete to authenticated
using (bucket_id = 'product-images' and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
