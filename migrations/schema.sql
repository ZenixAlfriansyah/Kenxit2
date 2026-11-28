-- KENXIT STORE — jalankan di Supabase SQL Editor (sekali).
create extension if not exists pgcrypto;
create table public.profiles(
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique, email text, avatar_url text,
  role text not null default 'user' check (role in ('user','admin')),
  status text not null default 'active' check (status in ('active','suspended')),
  created_at timestamptz not null default now());
create table public.categories(
  id uuid primary key default gen_random_uuid(),
  name text not null, slug text not null unique, description text,
  status text not null default 'active' check (status in ('active','inactive')),
  display_order int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.products(
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null, slug text not null unique, image_url text, description text,
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.product_variants(
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  duration text not null, price numeric(12,0) not null check (price >= 0),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.favorites(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(), unique(user_id, product_id));
create table public.orders(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null, category_name text, duration text not null,
  price numeric(12,0) not null,
  status text not null default 'pending' check (status in ('pending','processing','done','cancelled')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.website_settings(
  id uuid primary key default gen_random_uuid(),
  setting_key text not null unique, setting_value text, updated_at timestamptz not null default now());

create index on public.products(category_id); create index on public.products(status);
create index on public.product_variants(product_id);
create index on public.favorites(user_id); create index on public.orders(user_id);
create index on public.orders(status); create index on public.categories(display_order);

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from profiles where id=auth.uid() and role='admin' and status='active') $$;

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
declare u text;
begin
  u := coalesce(new.raw_user_meta_data->>'username', split_part(new.email,'@',1));
  if exists(select 1 from profiles where username=u) then u := u||'_'||substr(new.id::text,1,4); end if;
  insert into profiles(id,username,email,avatar_url) values(new.id,u,new.email,new.raw_user_meta_data->>'avatar_url');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.guard_profile() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if (new.role<>old.role or new.status<>old.status or new.id<>old.id) and not public.is_admin() then
    raise exception 'forbidden'; end if;
  return new;
end $$;
create trigger guard_profile before update on public.profiles for each row execute function public.guard_profile();

alter table profiles enable row level security; alter table categories enable row level security;
alter table products enable row level security; alter table product_variants enable row level security;
alter table favorites enable row level security; alter table orders enable row level security;
alter table website_settings enable row level security;

create policy p_sel on profiles for select using (id=auth.uid() or is_admin());
create policy p_upd on profiles for update using (id=auth.uid() or is_admin());
create policy c_sel on categories for select using (true);
create policy c_adm on categories for all using (is_admin()) with check (is_admin());
create policy pr_sel on products for select using (true);
create policy pr_adm on products for all using (is_admin()) with check (is_admin());
create policy v_sel on product_variants for select using (true);
create policy v_adm on product_variants for all using (is_admin()) with check (is_admin());
create policy f_all on favorites for all using (user_id=auth.uid()) with check (user_id=auth.uid());
-- orders dibuat HANYA oleh Worker (service role): harga tidak bisa dimanipulasi dari browser
create policy o_sel on orders for select using (user_id=auth.uid() or is_admin());
create policy o_adm on orders for update using (is_admin()) with check (is_admin());
create policy s_sel on website_settings for select using (true);
create policy s_adm on website_settings for all using (is_admin()) with check (is_admin());

insert into categories(name,slug,display_order) values
('Mobile Legends','mobile-legends',1),('Free Fire','free-fire',2),('PUBG Mobile','pubg-mobile',3),('Game Lainnya','game-lainnya',4);
insert into website_settings(setting_key,setting_value) values
('site_name','KENXIT STORE'),('logo_url',''),('banner_title','Katalog Produk Digital'),
('banner_text','Pilih produk, pilih durasi, pesan lewat WhatsApp.'),('footer','© KENXIT STORE'),
('whatsapp_url','https://wa.me/6285701863281'),('telegram_url','https://t.me/'),
('order_number','6285701863281'),('per_page','12');
-- Jadikan admin setelah mendaftar: update profiles set role='admin' where email='emailanda@gmail.com';
