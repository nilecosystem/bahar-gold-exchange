import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { CommercePrice } from '@/components/CommercePrice';
import { categoriesQuery, useLivePrices, useUsdPrices } from '@/lib/prices';
import { categoryGroup, groupLabels } from '@/lib/storefront';
import { useI18n } from '@/lib/i18n';

/** Only existing catalog products are shown; never seed an offer to fill an empty collection. */
export function NileCollections() {
 const { t, lang } = useI18n();
 const { data: categories = [] } = useQuery(categoriesQuery);
 const { data: products = [] } = useLivePrices(); const usd = useUsdPrices();
 return <div className="mt-10 space-y-10">{(['nile_software','crypto_packages'] as const).map(group => {
  const cats = categories.filter(c => categoryGroup(c.storefront_group) === group);
  const items = products.filter(p => cats.some(c => c.id === p.category_id));
  return <section key={group} className="border-t border-border pt-6"><h2 className="text-xl font-bold">{t(groupLabels[group])}</h2>
   {!items.length && <p className="mt-3 text-sm text-muted-foreground">{t('pendingSupply')}</p>}
   <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">{items.map(p => <Link key={p.sku} to="/buy/$sku" params={{sku:p.sku}} search={{}} className="overflow-hidden rounded-lg border border-border bg-card">
    {p.image_url && <img src={p.image_url} alt={lang==='fa'?p.name_fa:p.name_en} className="aspect-square w-full object-cover" loading="lazy" />}
    <div className="p-3"><h3 className="font-semibold">{lang==='fa'?p.name_fa:p.name_en}</h3><CommercePrice usd={usd[p.sku]} toman={Number(p.buy_price)} /></div>
   </Link>)}</div>
   {!!cats.length && <div className="mt-3 flex flex-wrap gap-2">{cats.map(c=><Button key={c.id} size="sm" variant="outline" asChild><Link to="/shop" search={{cat:c.id}}>{lang==='fa'?c.name_fa:c.name_en}</Link></Button>)}</div>}
  </section>;
 })}</div>;
}