
alter table public.profiles add column kyc_level int not null default 0 check (kyc_level between 0 and 3);
update public.profiles set kyc_level = 1 where kyc_status = 'approved';

create or replace function public.kyc_level_guard() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.kyc_level is distinct from old.kyc_level and not public.has_role(auth.uid(),'admin') and auth.uid() is not null then
    raise exception 'not_allowed';
  end if;
  if new.kyc_status <> 'approved' and not public.has_role(auth.uid(),'admin') then new.kyc_level := 0; end if;
  return new;
end $$;
create trigger profiles_kyc_level_guard before update on public.profiles for each row execute function public.kyc_level_guard();

alter table public.payment_methods add column currency text not null default 'IRR' check (currency in ('IRR','USD','CRYPTO'));
alter table public.payment_methods add column min_kyc_level int not null default 1 check (min_kyc_level between 1 and 3);
update public.payment_methods set currency='IRR', min_kyc_level=1 where id in ('gateway','card_transfer','branch_cash');
update public.payment_methods set currency='CRYPTO', min_kyc_level=3 where id='usdt';
insert into public.payment_methods (id,name_fa,name_en,currency,min_kyc_level,enabled,sort) values
 ('usd_transfer','پرداخت دلاری (حواله ارزی)','USD payment (wire transfer)','USD',2,false,5);

create or replace function public.place_order(_sku text, _qty int, _delivery text, _branch text, _payment text,
  _province text default null, _city text default null, _address text default null, _postal text default null, _capital boolean default true)
 returns uuid language plpgsql security definer set search_path to 'public'
as $$
declare uid uuid := auth.uid(); price numeric; st int; open boolean; maxq int; oid uuid; z delivery_zones; emin int; emax int; lvl int; need int;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  select case when kyc_status='approved' then greatest(kyc_level,1) else 0 end into lvl from profiles where id = uid;
  if coalesce(lvl,0) < 1 then raise exception 'kyc_required'; end if;
  select cp.buy_price, cp.sales_open, cp.max_per_order into price, open, maxq from current_prices() cp where cp.sku = _sku;
  if price is null then raise exception 'unknown_product'; end if;
  if _qty < 1 or _qty > maxq then raise exception 'invalid_qty'; end if;
  if not open then raise exception 'sales_closed'; end if;
  select min_kyc_level into need from payment_methods where id = _payment and enabled;
  if need is null then raise exception 'payment_unavailable'; end if;
  if lvl < need then raise exception 'kyc_level_low'; end if;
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
