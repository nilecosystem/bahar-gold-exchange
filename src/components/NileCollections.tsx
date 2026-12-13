import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { CommercePrice } from '@/components/CommercePrice';
import { categoriesQuery, useLivePrices, useUsdPrices } from "@/lib/prices";
import { categoryGroup, groupLabels } from "@/lib/storefront";
import { useI18n } from "@/lib/i18n";

/** Only existing catalog products are shown; never seed an offer to fill an empty collection. */
export function NileCollections() {
  const { t, lang } = useI18n();
  const { data: categories = [] } = useQuery(categoriesQuery);
  const { data: products = [] } = useLivePrices();
  const usd = useUsdPrices();

  return (
    <div className="mt-12 space-y-10">
      {(["nile_software", "crypto_packages"] as const).map((group) => {
        const cats = categories.filter((c) => categoryGroup(c.storefront_group) === group);
        const items = products.filter((p) => cats.some((c) => c.id === p.category_id));
        return (
          <section key={group} className="border-t border-border pt-8">
            <h3 className="text-gradient-gold text-xl font-semibold sm:text-2xl">{t(groupLabels[group])}</h3>
            {!items.length && <p className="mt-3 text-sm text-muted-foreground">{t("pendingSupply")}</p>}
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {items.map((p) => (
                <Link
                  key={p.sku}
                  to="/buy/$sku"
                  params={{ sku: p.sku }}
                  search={{}}
                  className="card-panel group overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:border-primary/45"
                >
                  {p.image_url && (
                    <div className="overflow-hidden border-b border-border/60 bg-surface">
                      <img
                        src={p.image_url}
                        alt={lang === "fa" ? p.name_fa : p.name_en}
                        className="aspect-square w-full object-cover transition duration-300 group-hover:scale-105"
                        loading="lazy"
                      />
                    </div>
                  )}
                  <div className="p-4">
                    <h4 className="font-sans text-sm font-semibold text-foreground">
                      {lang === "fa" ? p.name_fa : p.name_en}
                    </h4>
                    <CommercePrice usd={usd[p.sku]} toman={Number(p.buy_price)} />
                  </div>
                </Link>
              ))}
            </div>
            {!!cats.length && (
              <div className="mt-4 flex flex-wrap gap-2">
                {cats.map((c) => (
                  <Button key={c.id} size="sm" variant="glass" asChild>
                    <Link to="/shop" search={{ cat: c.id }}>
                      {lang === "fa" ? c.name_fa : c.name_en}
                    </Link>
                  </Button>
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
