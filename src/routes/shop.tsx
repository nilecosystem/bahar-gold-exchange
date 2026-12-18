import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatMoney, useI18n } from "@/lib/i18n";
import { categoriesQuery, useLivePrices, useUsdPrices } from "@/lib/prices";
import { categoryGroup, groupLabels, storefrontSections } from "@/lib/storefront";
import { CommercePrice, Consultation } from '@/components/CommercePrice';
import { useCommerce } from '@/lib/commerce';
import { GiftCardInfo } from '@/components/GiftCardInfo';
import { useProductExtras } from '@/lib/gift-cards';
import { CryptoShopSection } from "@/components/CryptoShopSection";
import { NileCollections } from '@/components/NileCollections';

export const Route = createFileRoute("/shop")({
  staticData: { sitemap: true },
  validateSearch: (s: Record<string, unknown>) => {
    const cat = typeof s["cat"] === "string" && s["cat"] ? (s["cat"] as string) : undefined;
    return cat ? { cat } : {};
  },
  head: () => ({
    meta: [
      { title: "Gift Cards, AI Subscriptions & Software | NileEcosystem.com" },
      { name: "description", content: "Apple, Google Play, PlayStation, Xbox, Steam and more gift cards in every region, plus AI subscriptions and software licences — transparent USD-based pricing." },
      { property: "og:title", content: "Gift Cards & Digital Products in Every Region | NileEcosystem.com" },
      { property: "og:description", content: "Choose your gift card region at checkout, see the price formula and follow step-by-step redeem guides." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Shop,
});

function Shop() {
  const { t, lang } = useI18n();
  const { cat } = Route.useSearch();
  const { data, isLoading } = useLivePrices();
  const usd = useUsdPrices();
  const display = useCommerce();
  const extras = useProductExtras();
  const { data: cats } = useQuery(categoriesQuery);
  const [qty, setQty] = useState<Record<string, number>>({});
  const open = data?.[0]?.sales_open ?? true;
  const visible = (cats ?? []).filter((c) => !cat || c.id === cat);
  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold">{t("shopTitle")}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{t("shopSub")}</p>
      <nav className="mt-4 flex flex-wrap gap-2" aria-label={t("storeCats")}>
        <Link
          to="/shop"
          search={{}}
          className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition ${!cat ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:border-primary/60"}`}
        >
          {t("allCats")}
        </Link>
        {storefrontSections.map((section) => <div key={section.id} className="w-full space-y-3 border-t border-border pt-3">
          <h2 className="font-bold">{t(section.label)}</h2>
          {section.groups.map((group) => {
            const groupCats = (cats ?? []).filter((c) => categoryGroup(c.storefront_group) === group);
            if (!groupCats.length) return null;
            return <div key={group} className="flex flex-wrap items-center gap-2">
              <span className="w-full text-sm text-muted-foreground sm:w-auto">{t(groupLabels[group])}</span>
              {groupCats.map((c) => <Button key={c.id} variant={cat === c.id ? "default" : "outline"} size="sm" asChild>
                <Link to="/shop" search={{ cat: c.id }}>{lang === "fa" ? c.name_fa : c.name_en}</Link>
              </Button>)}
            </div>;
          })}
        </div>)}
      </nav>
      {isLoading && <div className="mt-6 h-40 animate-pulse rounded-xl bg-card" />}
      {visible.map((c) => {
        const items = (data ?? []).filter((p) => p.category_id === c.id);
        return (
          <section key={c.id} className="mt-8">
            <h2 className="font-bold text-primary">{lang === "fa" ? c.name_fa : c.name_en}</h2>
            <p className="mt-2 text-sm leading-7 text-muted-foreground">{lang === "fa" ? c.description_fa : c.description_en}</p>
            {!items.length && <p className="mt-2 text-sm text-muted-foreground">{t("pendingSupply")}</p>}
            <ul className="mt-3 divide-y divide-border rounded-xl border border-border bg-card/85 backdrop-blur">
              {items.map((p) => {
                const max = Math.min(p.max_per_order, p.stock);
                const q = Math.min(qty[p.sku] ?? 1, Math.max(1, max));
                const can = open && max > 0;
                return (
                  <li key={p.sku} className="flex flex-wrap items-center gap-3 p-3">
                    {p.image_url && <img src={p.image_url} alt={lang === "fa" ? p.name_fa : p.name_en} loading="lazy" className="size-14 rounded-md object-cover" />}
                    <div className="min-w-0 flex-1">
                      <Link to="/products/$sku" params={{ sku: p.sku }} className="font-semibold hover:text-primary">{lang === "fa" ? p.name_fa : p.name_en}</Link>
                      <CommercePrice usd={usd[p.sku]} toman={Number(p.buy_price)}/><GiftCardInfo extras={extras[p.sku]} /><Consultation/>
                      {!can && <p className="text-xs text-muted-foreground">{t("outOfStock")}</p>}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button size="icon" variant="outline" aria-label="-" disabled={!can || q <= 1} onClick={() => setQty({ ...qty, [p.sku]: q - 1 })}><Minus className="size-4" /></Button>
                      <span className="tabular w-8 text-center font-bold">{formatMoney(q, lang)}</span>
                      <Button size="icon" variant="outline" aria-label="+" disabled={!can || q >= max} onClick={() => setQty({ ...qty, [p.sku]: q + 1 })}><Plus className="size-4" /></Button>
                    </div>
                    <div className="w-full text-end sm:w-auto">
                      {can ? (
                        <Button variant="gold" asChild><Link to="/buy/$sku" params={{ sku: p.sku }} search={{ qty: q }}>{t("buyAndPay")}{!display.usd_only && <> · <span className="tabular">{formatMoney(Number(p.buy_price) * q, lang)}</span></>}</Link></Button>
                      ) : <Button variant="gold" disabled>{t("buy")}</Button>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      <CryptoShopSection />
      {!cat && <NileCollections />}
    </main>
  );
}
