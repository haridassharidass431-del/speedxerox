-- SUPER SPEED XEROX schema. Run once in Supabase SQL Editor for project
-- https://bcipauuycxuqfxaxjpxw.supabase.co

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  customer_number text unique,
  full_name text not null default '',
  phone text not null unique,
  points integer not null default 0 check (points >= 0),
  created_at timestamptz not null default now()
);

create sequence if not exists public.customer_number_seq as integer start 1 increment 1;

create or replace function public.set_customer_number()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.customer_number is null or btrim(new.customer_number) = '' then
    new.customer_number := lpad(nextval('public.customer_number_seq')::text, 3, '0');
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_customer_number on public.profiles;
create trigger trg_profiles_customer_number before insert on public.profiles
for each row execute function public.set_customer_number();

update public.profiles
set customer_number = lpad(nextval('public.customer_number_seq')::text, 3, '0')
where customer_number is null or btrim(customer_number) = '';

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.loyalty_transactions (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete restrict,
  admin_id uuid not null references public.admin_users(user_id) on delete restrict,
  points integer not null check (points > 0),
  purchase_amount numeric(12,2) not null check (purchase_amount > 0),
  receipt_reference text not null,
  description text not null default 'Purchase reward',
  created_at timestamptz not null default now(),
  constraint loyalty_transactions_receipt_unique unique (receipt_reference)
);

create table if not exists public.print_orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  service text not null,
  copies integer not null check (copies > 0),
  file_path text not null,
  delivery_type text not null check (delivery_type in ('Shop pickup','Door delivery')),
  address text,
  instructions text,
  status text not null default 'Received' check (status in ('Received','In progress','Ready','Completed','Cancelled')),
  created_at timestamptz not null default now(),
  check ((delivery_type = 'Shop pickup') or nullif(trim(address), '') is not null)
);

create index if not exists profiles_phone_idx on public.profiles(phone);
create index if not exists loyalty_transactions_customer_created_idx on public.loyalty_transactions(customer_id, created_at desc);
create index if not exists print_orders_customer_created_idx on public.print_orders(customer_id, created_at desc);
create index if not exists print_orders_created_idx on public.print_orders(created_at desc);

create or replace function public.is_shop_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admin_users where user_id = (select auth.uid())) $$;
revoke all on function public.is_shop_admin() from public;
grant execute on function public.is_shop_admin() to authenticated;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles(id, full_name, phone)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), coalesce(new.raw_user_meta_data ->> 'phone', ''));
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Backfill accounts that were registered before this schema was installed.
insert into public.profiles(id, full_name, phone)
select u.id,
       coalesce(u.raw_user_meta_data ->> 'full_name', ''),
       coalesce(nullif(u.raw_user_meta_data ->> 'phone', ''), 'MISSING-' || u.id::text)
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id)
on conflict (id) do nothing;

create or replace function public.admin_add_points(p_customer_id uuid, p_amount numeric, p_receipt_reference text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_profile public.profiles%rowtype;
  v_points integer;
  v_reference text := nullif(trim(p_receipt_reference), '');
begin
  if not (select public.is_shop_admin()) then raise exception 'Only shop admins can add points'; end if;
  if p_customer_id is null then raise exception 'Customer QR is required'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Purchase amount must be greater than zero'; end if;
  if v_reference is null then raise exception 'A unique receipt reference is required'; end if;
  v_points := floor(p_amount / 10)::integer;
  if v_points < 1 then raise exception 'Minimum eligible purchase is ₹10'; end if;
  select * into v_profile from public.profiles where id = p_customer_id for update;
  if not found then raise exception 'Customer not found'; end if;
  -- Unique receipt_reference guarantees that retries cannot award the same sale twice.
  insert into public.loyalty_transactions(customer_id, admin_id, points, purchase_amount, receipt_reference)
  values (v_profile.id, (select auth.uid()), v_points, p_amount, v_reference);
  update public.profiles set points = points + v_points where id = v_profile.id returning * into v_profile;
  return jsonb_build_object('points_added', v_points, 'new_balance', v_profile.points);
exception when unique_violation then
  raise exception 'That receipt reference has already been used';
end;
$$;
revoke all on function public.admin_add_points(uuid,numeric,text) from public;
grant execute on function public.admin_add_points(uuid,numeric,text) to authenticated;

alter table public.profiles enable row level security;
alter table public.admin_users enable row level security;
alter table public.loyalty_transactions enable row level security;
alter table public.print_orders enable row level security;

drop policy if exists profiles_read_self_or_admin on public.profiles;
create policy profiles_read_self_or_admin on public.profiles for select to authenticated
using (id = (select auth.uid()) or (select public.is_shop_admin()));
-- No browser UPDATE policy on profiles: points, customer IDs and contact data are protected.

drop policy if exists admin_users_read_self_or_admin on public.admin_users;
create policy admin_users_read_self_or_admin on public.admin_users for select to authenticated
using (user_id = (select auth.uid()) or (select public.is_shop_admin()));

drop policy if exists loyalty_read_self_or_admin on public.loyalty_transactions;
create policy loyalty_read_self_or_admin on public.loyalty_transactions for select to authenticated
using (customer_id = (select auth.uid()) or (select public.is_shop_admin()));

drop policy if exists orders_read_self_or_admin on public.print_orders;
create policy orders_read_self_or_admin on public.print_orders for select to authenticated
using (customer_id = (select auth.uid()) or (select public.is_shop_admin()));
drop policy if exists orders_insert_self on public.print_orders;
create policy orders_insert_self on public.print_orders for insert to authenticated
with check (customer_id = (select auth.uid()));
drop policy if exists orders_update_admin on public.print_orders;
create policy orders_update_admin on public.print_orders for update to authenticated
using ((select public.is_shop_admin())) with check ((select public.is_shop_admin()));

revoke all on public.profiles, public.admin_users, public.loyalty_transactions, public.print_orders from anon, authenticated;
grant select on public.profiles, public.admin_users, public.loyalty_transactions, public.print_orders to authenticated;
grant insert on public.print_orders to authenticated;
grant update(status) on public.print_orders to authenticated;

-- Private PDF bucket and per-customer folder access.
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('print-orders', 'print-orders', false, 20971520, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 20971520, allowed_mime_types = array['application/pdf'];
drop policy if exists print_pdf_upload_own on storage.objects;
create policy print_pdf_upload_own on storage.objects for insert to authenticated
with check (bucket_id = 'print-orders' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists print_pdf_read_own_or_admin on storage.objects;
create policy print_pdf_read_own_or_admin on storage.objects for select to authenticated
using (bucket_id = 'print-orders' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_shop_admin())));
drop policy if exists print_pdf_delete_own_or_admin on storage.objects;
create policy print_pdf_delete_own_or_admin on storage.objects for delete to authenticated
using (bucket_id = 'print-orders' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_shop_admin())));

-- Admin provisioning: after a user registers, run this from SQL Editor using
-- the user's auth.users UUID. Never expose a service_role key to the browser.
-- insert into public.admin_users(user_id) values ('YOUR-AUTH-USER-UUID');
