ALTER TABLE public.products ADD COLUMN price_usd numeric;
COMMENT ON COLUMN public.products.price_usd IS 'Official USD price; toman = price_usd * (usd_rate + 20000)';
CREATE OR REPLACE FUNCTION public.current_prices()
 RETURNS TABLE(sku text, name_fa text, name_en text, weight_g numeric, fineness numeric, stock integer, max_per_order integer, category_id uuid, image_url text, description_fa text, description_en text, buy_price numeric, sell_price numeric, updated_at timestamp with time zone, sales_open boolean, price_mode text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select p.sku, p.name_fa, p.name_en, p.weight_g, p.fineness, p.stock, p.max_per_order, p.category_id, p.image_url, p.description_fa, p.description_en,
    case when p.price_usd is not null then round(p.price_usd*(m.usd_rate+20000), -3) when p.fixed_price is not null then p.fixed_price else round(((p.weight_g*p.fineness*(m.gold_usd_oz/31.1035)*m.usd_rate) + p.premium) * (1 + m.spread_pct/200), -3) end,
    case when p.price_usd is not null then round(p.price_usd*(m.usd_rate+20000), -3) when p.fixed_price is not null then p.fixed_price else round(((p.weight_g*p.fineness*(m.gold_usd_oz/31.1035)*m.usd_rate) + p.premium) * (1 - m.spread_pct/200), -3) end,
    m.updated_at, m.sales_open, m.price_mode
  from public.products p cross join public.market m
  left join public.categories c on c.id = p.category_id
  where p.active and coalesce(c.active, true) order by p.sort
$function$;