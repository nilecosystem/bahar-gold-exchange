create type public.app_role as enum ('admin','user');
create type public.kyc_status as enum ('none','pending','approved','rejected');
create type public.order_status as enum ('pending_payment','paid','ready','handed_over','cancelled');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;

create policy "own roles readable" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  mobile text,
  national_id text,
  card_number text,
  kyc_status kyc_status not null default 'none',
  kyc_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "read own or admin" on public.profiles for select to authenticated using (id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "update own or admin" on public.profiles for update to authenticated using (id = auth.uid() or public.has_role(auth.uid(),'admin'));

-- validators
create or replace function public.valid_national_id(v text) returns boolean language plpgsql immutable as $$
declare s int := 0; c int; i int;
begin
  if v is null or v !~ '^[0-9]{10}$' or v ~ '^(\d)\1{9}$' then return false; end if;
  for i in 1..9 loop s := s + substr(v,i,1)::int * (11 - i); end loop;
  s := s % 11; c := substr(v,10,1)::int;
  return (s < 2 and c = s) or (s >= 2 and c = 11 - s);
end $$;

create or replace function public.valid_card(v text) returns boolean language plpgsql immutable as $$
declare s int := 0; d int; i int; n int;
begin
  if v is null or v !~ '^[0-9]{16}$' then return false; end if;
  n := length(v);
  for i in 1..n loop
    d := substr(v, n - i + 1, 1)::int;
    if i % 2 = 0 then d := d * 2; if d > 9 then d := d - 9; end if; end if;
    s := s + d;
  end loop;
  return s % 10 = 0;
end $$;

create or replace function public.profiles_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(),'admin') then
    -- users may only submit for review; cannot approve themselves
    if new.kyc_status is distinct from old.kyc_status and new.kyc_status <> 'pending' then
      raise exception 'not allowed';
    end if;
    if old.kyc_status = 'approved' and (new.national_id is distinct from old.national_id or new.card_number is distinct from old.card_number or new.mobile is distinct from old.mobile) then
      new.kyc_status := 'pending';
    end if;
    new.kyc_note := old.kyc_note;
    new.email := old.email;
  end if;
  if new.kyc_status = 'pending' then
    if not public.valid_national_id(new.national_id) then raise exception 'invalid_national_id'; end if;
    if not public.valid_card(new.card_number) then raise exception 'invalid_card'; end if;
    if new.mobile is null or new.mobile !~ '^09[0-9]{9}$' then raise exception 'invalid_mobile'; end if;
    if coalesce(trim(new.full_name),'') = '' then raise exception 'invalid_name'; end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger profiles_guard before update on public.profiles for each row execute function public.profiles_guard();

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name) values (new.id, new.email, new.raw_user_meta_data->>'full_name');
  insert into public.user_roles (user_id, role) values (new.id, 'user');
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- catalog & market
create table public.products (
  sku text primary key,
  name_fa text not null,
  name_en text not null,
  weight_g numeric(8,4) not null,
  fineness numeric(5,4) not null default 0.9,
  premium numeric(18,0) not null default 0,
  stock int not null default 0,
  sort int not null default 0,
  active boolean not null default true
);
grant select on public.products to anon, authenticated;
grant update on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "public read" on public.products for select to anon, authenticated using (true);
create policy "admin update" on public.products for update to authenticated using (public.has_role(auth.uid(),'admin'));

create table public.market (
  id int primary key default 1 check (id = 1),
  gold_usd_oz numeric(12,2) not null,
  usd_rate numeric(14,0) not null,
  spread_pct numeric(5,2) not null default 1.5,
  sales_open boolean not null default true,
  updated_at timestamptz not null default now()
);
grant select on public.market to anon, authenticated;
grant update on public.market to authenticated;
grant all on public.market to service_role;
alter table public.market enable row level security;
create policy "public read" on public.market for select to anon, authenticated using (true);
create policy "admin update" on public.market for update to authenticated using (public.has_role(auth.uid(),'admin'));
create or replace function public.touch_market() returns trigger language plpgsql as $$ begin new.updated_at := now(); return new; end $$;
create trigger touch_market before update on public.market for each row execute function public.touch_market();

insert into public.market (id, gold_usd_oz, usd_rate, spread_pct) values (1, 4000, 100000, 1.5);
insert into public.products (sku,name_fa,name_en,weight_g,fineness,premium,stock,sort) values
 ('full','سکه تمام بهار آزادی','Full Bahar Azadi',8.1350,0.9000,8000000,25,1),
 ('half','نیم سکه بهار آزادی','Half Bahar Azadi',4.0675,0.9000,6000000,40,2),
 ('quarter','ربع سکه بهار آزادی','Quarter Bahar Azadi',2.0338,0.9000,5000000,60,3),
 ('gerami','سکه یک گرمی','One-gram coin',1.0100,0.9000,3000000,80,4);

create or replace function public.current_prices()
returns table (sku text, name_fa text, name_en text, weight_g numeric, stock int, buy_price numeric, sell_price numeric, updated_at timestamptz, sales_open boolean)
language sql stable security definer set search_path = public as $$
  select p.sku, p.name_fa, p.name_en, p.weight_g, p.stock,
    round(((p.weight_g*p.fineness*(m.gold_usd_oz/31.1035)*m.usd_rate) + p.premium) * (1 + m.spread_pct/200), -3) as buy_price,
    round(((p.weight_g*p.fineness*(m.gold_usd_oz/31.1035)*m.usd_rate) + p.premium) * (1 - m.spread_pct/200), -3) as sell_price,
    m.updated_at, m.sales_open
  from public.products p cross join public.market m
  where p.active order by p.sort
$$;
grant execute on function public.current_prices() to anon, authenticated;

-- orders
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  sku text not null references public.products(sku),
  qty int not null,
  unit_price numeric(18,0) not null,
  total numeric(18,0) not null,
  branch text not null,
  status order_status not null default 'pending_payment',
  pickup_code text not null,
  created_at timestamptz not null default now(),
  handed_over_at timestamptz
);
grant select, update on public.orders to authenticated;
grant all on public.orders to service_role;
alter table public.orders enable row level security;
create policy "own or admin read" on public.orders for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "admin update" on public.orders for update to authenticated using (public.has_role(auth.uid(),'admin'));

create or replace function public.place_order(_sku text, _qty int, _branch text)
returns uuid language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); price numeric; st int; open boolean; oid uuid;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  if (select kyc_status from profiles where id = uid) <> 'approved' then raise exception 'kyc_required'; end if;
  if _qty < 1 or _qty > 10 then raise exception 'invalid_qty'; end if;
  if coalesce(trim(_branch),'') = '' then raise exception 'invalid_branch'; end if;
  select cp.buy_price, cp.sales_open into price, open from current_prices() cp where cp.sku = _sku;
  if price is null then raise exception 'unknown_product'; end if;
  if not open then raise exception 'sales_closed'; end if;
  update products set stock = stock - _qty where sku = _sku and stock >= _qty returning stock into st;
  if st is null then raise exception 'out_of_stock'; end if;
  insert into orders (user_id, sku, qty, unit_price, total, branch, pickup_code)
  values (uid, _sku, _qty, price, price*_qty, _branch, lpad((floor(random()*1000000))::int::text, 6, '0'))
  returning id into oid;
  return oid;
end $$;
grant execute on function public.place_order(text,int,text) to authenticated;

create or replace function public.hand_over(_order uuid, _code text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(),'admin') then raise exception 'forbidden'; end if;
  update orders set status = 'handed_over', handed_over_at = now()
  where id = _order and status = 'ready' and pickup_code = _code;
  return found;
end $$;
grant execute on function public.hand_over(uuid,text) to authenticated;

create or replace function public.cancel_restock() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    update products set stock = stock + old.qty where sku = old.sku;
  end if;
  return new;
end $$;
create trigger cancel_restock after update on public.orders for each row execute function public.cancel_restock();

-- support tickets
create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  subject text not null check (char_length(subject) between 1 and 200),
  message text not null check (char_length(message) between 1 and 4000),
  reply text,
  status text not null default 'open',
  created_at timestamptz not null default now()
);
grant select, insert, update on public.tickets to authenticated;
grant all on public.tickets to service_role;
alter table public.tickets enable row level security;
create policy "own or admin read" on public.tickets for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "insert own" on public.tickets for insert to authenticated with check (user_id = auth.uid());
create policy "admin update" on public.tickets for update to authenticated using (public.has_role(auth.uid(),'admin'));

alter publication supabase_realtime add table public.market;
alter publication supabase_realtime add table public.products;