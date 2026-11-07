
-- Categories
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name_fa text not null,
  name_en text not null,
  sort int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;
grant all on public.categories to service_role;
alter table public.categories enable row level security;
create policy "public read active" on public.categories for select to anon, authenticated using (active or public.has_role(auth.uid(),'admin'));
create policy "admin insert" on public.categories for insert to authenticated with check (public.has_role(auth.uid(),'admin'));
create policy "admin update" on public.categories for update to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "admin delete" on public.categories for delete to authenticated using (public.has_role(auth.uid(),'admin'));

insert into public.categories (id, name_fa, name_en, sort) values
 ('00000000-0000-0000-0000-0000000000c1','سکه بهار آزادی','Bahar Azadi coins',1),
 ('00000000-0000-0000-0000-0000000000c2','شمش طلا','Gold bars',2);

-- Products: new columns + admin create/delete
alter table public.products add column category_id uuid references public.categories(id) on delete set null;
alter table public.products add column description_fa text;
alter table public.products add column description_en text;
alter table public.products add column image_url text;
alter table public.products add column max_per_order int not null default 10;
grant insert, delete on public.products to authenticated;
create policy "admin insert" on public.products for insert to authenticated with check (public.has_role(auth.uid(),'admin'));
create policy "admin delete" on public.products for delete to authenticated using (public.has_role(auth.uid(),'admin'));

update public.products set category_id='00000000-0000-0000-0000-0000000000c1';
update public.products set name_fa='سکه یک گرمی بانک مرکزی', name_en='Central Bank one-gram coin' where sku='gerami';
insert into public.products (sku,name_fa,name_en,weight_g,fineness,premium,stock,sort,active,category_id) values
 ('bar-1oz','شمش ۱ اونسی طلا','1 oz gold bar',31.1035,0.995,0,0,5,true,'00000000-0000-0000-0000-0000000000c2'),
 ('bar-20g','شمش ۲۰ گرمی طلا','20 g gold bar',20,0.995,0,0,6,true,'00000000-0000-0000-0000-0000000000c2'),
 ('bar-10g','شمش ۱۰ گرمی طلا','10 g gold bar',10,0.995,0,0,7,true,'00000000-0000-0000-0000-0000000000c2'),
 ('bar-5g','شمش ۵ گرمی طلا','5 g gold bar',5,0.995,0,0,8,true,'00000000-0000-0000-0000-0000000000c2');

-- Market: live/manual mode
alter table public.market add column price_mode text not null default 'live' check (price_mode in ('live','manual'));
alter table public.market add column live_fetched_at timestamptz;
alter table public.market add column live_error text;
alter table public.market add column live_source text;

-- Payment methods (public list of enabled methods)
create table public.payment_methods (
  id text primary key,
  name_fa text not null,
  name_en text not null,
  instructions_fa text,
  instructions_en text,
  enabled boolean not null default false,
  sort int not null default 0
);
grant select on public.payment_methods to anon, authenticated;
grant update on public.payment_methods to authenticated;
grant all on public.payment_methods to service_role;
alter table public.payment_methods enable row level security;
create policy "public read" on public.payment_methods for select to anon, authenticated using (enabled or public.has_role(auth.uid(),'admin'));
create policy "admin update" on public.payment_methods for update to authenticated using (public.has_role(auth.uid(),'admin'));
insert into public.payment_methods (id,name_fa,name_en,enabled,sort) values
 ('gateway','درگاه بانکی آنلاین','Online bank gateway',false,1),
 ('card_transfer','کارت به کارت (با بررسی مدیر)','Card transfer (admin review)',false,2),
 ('branch_cash','پرداخت حضوری در شعبه','Pay in branch',false,3),
 ('usdt','تتر USDT (غیرفعال تا مجوز)','USDT (disabled until licensed)',false,4);

-- Payment gateways (admin-only, holds merchant keys)
create table public.payment_gateways (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  title text not null,
  merchant_id text,
  api_key text,
  terminal_id text,
  callback_url text,
  sandbox boolean not null default true,
  enabled boolean not null default false,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.payment_gateways to authenticated;
grant all on public.payment_gateways to service_role;
alter table public.payment_gateways enable row level security;
create policy "admin all" on public.payment_gateways for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

-- Delivery zones (per province)
create table public.delivery_zones (
  province text primary key,
  capital_min int not null default 2,
  capital_max int not null default 4,
  other_min int not null default 5,
  other_max int not null default 10,
  sort int not null default 0
);
grant select on public.delivery_zones to anon, authenticated;
grant update on public.delivery_zones to authenticated;
grant all on public.delivery_zones to service_role;
alter table public.delivery_zones enable row level security;
create policy "public read" on public.delivery_zones for select to anon, authenticated using (true);
create policy "admin update" on public.delivery_zones for update to authenticated using (public.has_role(auth.uid(),'admin'));
insert into public.delivery_zones (province, sort) select p, row_number() over () from unnest(array[
 'تهران','البرز','اصفهان','فارس','خراسان رضوی','آذربایجان شرقی','آذربایجان غربی','اردبیل','بوشهر','چهارمحال و بختیاری','خراسان جنوبی','خراسان شمالی','خوزستان','زنجان','سمنان','سیستان و بلوچستان','قزوین','قم','کردستان','کرمان','کرمانشاه','کهگیلویه و بویراحمد','گلستان','گیلان','لرستان','مازندران','مرکزی','هرمزگان','همدان','یزد','ایلام']) p;

-- Orders: delivery + payment
alter table public.orders add column delivery_method text not null default 'pickup';
alter table public.orders add column payment_method text;
alter table public.orders add column province text;
alter table public.orders add column city text;
alter table public.orders add column address text;
alter table public.orders add column postal_code text;
alter table public.orders add column eta_min int;
alter table public.orders add column eta_max int;

-- Prices: category + fineness, ordered
drop function public.current_prices();
create function public.current_prices()
 returns table(sku text, name_fa text, name_en text, weight_g numeric, fineness numeric, stock integer, max_per_order int, category_id uuid, image_url text, description_fa text, description_en text, buy_price numeric, sell_price numeric, updated_at timestamptz, sales_open boolean, price_mode text)
 language sql stable security definer set search_path to 'public'
as $$
  select p.sku, p.name_fa, p.name_en, p.weight_g, p.fineness, p.stock, p.max_per_order, p.category_id, p.image_url, p.description_fa, p.description_en,
    round(((p.weight_g*p.fineness*(m.gold_usd_oz/31.1035)*m.usd_rate) + p.premium) * (1 + m.spread_pct/200), -3),
    round(((p.weight_g*p.fineness*(m.gold_usd_oz/31.1035)*m.usd_rate) + p.premium) * (1 - m.spread_pct/200), -3),
    m.updated_at, m.sales_open, m.price_mode
  from public.products p cross join public.market m
  left join public.categories c on c.id = p.category_id
  where p.active and coalesce(c.active, true) order by p.sort
$$;
grant execute on function public.current_prices() to anon, authenticated;

drop function public.place_order(text,int,text);
create function public.place_order(_sku text, _qty int, _delivery text, _branch text, _payment text,
  _province text default null, _city text default null, _address text default null, _postal text default null, _capital boolean default true)
 returns uuid language plpgsql security definer set search_path to 'public'
as $$
declare uid uuid := auth.uid(); price numeric; st int; open boolean; maxq int; oid uuid; z delivery_zones; emin int; emax int;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  if (select kyc_status from profiles where id = uid) <> 'approved' then raise exception 'kyc_required'; end if;
  select cp.buy_price, cp.sales_open, cp.max_per_order into price, open, maxq from current_prices() cp where cp.sku = _sku;
  if price is null then raise exception 'unknown_product'; end if;
  if _qty < 1 or _qty > maxq then raise exception 'invalid_qty'; end if;
  if not open then raise exception 'sales_closed'; end if;
  if not exists (select 1 from payment_methods where id = _payment and enabled) then raise exception 'payment_unavailable'; end if;
  if _delivery = 'pickup' then
    if coalesce(trim(_branch),'') = '' then raise exception 'invalid_branch'; end if;
  elsif _delivery = 'post' then
    select * into z from delivery_zones where province = _province;
    if z.province is null or coalesce(trim(_city),'')='' or length(coalesce(trim(_address),'')) < 10 or coalesce(_postal,'') !~ '^[0-9]{10}$' then raise exception 'invalid_address'; end if;
    if _capital then emin := z.capital_min; emax := z.capital_max; else emin := z.other_min; emax := z.other_max; end if;
  else raise exception 'invalid_delivery'; end if;
  update products set stock = stock - _qty where sku = _sku and stock >= _qty returning stock into st;
  if st is null then raise exception 'out_of_stock'; end if;
  insert into orders (user_id, sku, qty, unit_price, total, branch, pickup_code, delivery_method, payment_method, province, city, address, postal_code, eta_min, eta_max)
  values (uid, _sku, _qty, price, price*_qty, case when _delivery='pickup' then _branch else 'post' end,
    lpad((floor(random()*1000000))::int::text, 6, '0'), _delivery, _payment,
    case when _delivery='post' then _province end, case when _delivery='post' then trim(_city) end,
    case when _delivery='post' then trim(_address) end, case when _delivery='post' then _postal end, emin, emax)
  returning id into oid;
  return oid;
end $$;
revoke execute on function public.place_order(text,int,text,text,text,text,text,text,text,boolean) from anon, public;
grant execute on function public.place_order(text,int,text,text,text,text,text,text,text,boolean) to authenticated;
