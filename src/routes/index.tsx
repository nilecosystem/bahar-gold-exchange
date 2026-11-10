import { createFileRoute, Link } from "@tanstack/react-router";
import { Megaphone, Globe2, ArrowLeft, CreditCard, Package, Coins, Banknote, KeyRound, Plane, PackageCheck } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { formatMoney, useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { categoriesQuery, useLivePrices, useUsdPrices } from "@/lib/prices";
import { shippingQuery } from "@/components/ShippingAdmin";
import { HomeCryptoHero, HomeNews } from "@/components/HomeCrypto";
import heroImg from "@/assets/hero-vault.jpg";
import { categoryGroup, groupLabels, storefrontSections } from "@/lib/storefront";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NileEcosystem.com | Your Digital Value Store" },
      { name: "description", content: "اولین فروشگاه با قابلیت عرضه جنس‌های خارجی در ایران و ارائه محصولات ایرانی به اقصی نقاط دنیا." },
      { property: "og:title", content: "NileEcosystem.com | Your Digital Value Store" },
      { property: "og:description", content: "عرضه جنس‌های خارجی در ایران و محصولات ایرانی به سراسر دنیا." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StoreHome,
});

function StoreHome() {
  const { t, lang } = useI18n();
  const { data: cats } = useQuery(categoriesQuery);
  const { data: products } = useLivePrices();
  const usd = useUsdPrices();
  const { data: ann } = useQuery({
    queryKey: ["announcement"],
    queryFn: async () => (await supabase.from("market").select("announcement_fa, announcement_en").eq("id", 1).single()).data,
    refetchInterval: 60_000,
  });
  const { data: ship } = useQuery(shippingQuery);
  const notice = lang === "fa" ? ann?.announcement_fa : ann?.announcement_en || ann?.announcement_fa;

  return (
    <main>
      <section className="relative isolate overflow-hidden border-b border-border">
        <img src={heroImg} alt="" width={1920} height={912} className="absolute inset-0 -z-20 size-full object-cover object-left" />
        <div className="absolute inset-0 -z-10 bg-hero-overlay" />
        <div className="mx-auto max-w-6xl px-4 py-14 text-center md:py-24">
          <Globe2 className="mx-auto mb-3 size-8 text-primary" />
          <h1 className="text-gold-gradient text-4xl font-extrabold md:text-6xl">{t("storeTitle")}</h1>
          <p className="mx-auto mt-4 max-w-2xl leading-8 text-muted-foreground">{t("storeSub")}</p>
          <Button className="mt-6" asChild><Link to="/gold">{t("navGold")}</Link></Button>
        </div>
      </section>

      <HomeCryptoHero />

      {notice && (
        <section className="mx-auto max-w-6xl px-4 pt-8">
          <div role="status" className="flex gap-3 rounded-xl border border-primary/40 bg-card/85 p-4 shadow-gold backdrop-blur">
            <Megaphone className="mt-0.5 size-5 shrink-0 text-primary" />
            <div><p className="font-bold text-primary">{t("announcement")}</p><p className="mt-1 whitespace-pre-line text-sm leading-7">{notice}</p></div>
          </div>
        </section>
      )}

      <HomeNews />

      <section id="shipping" className="mx-auto max-w-6xl px-4 pt-8">
        <h2 className="flex items-center gap-3 text-2xl font-bold"><Plane className="size-7 text-primary" />{t("shipTitle")}</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {([["shipInTitle", "shipInText", PackageCheck, "import"], ["shipOutTitle", "shipOutText", Globe2, "export"]] as const).map(([h, d, Icon, dir]) => (
            <div key={h} className="rounded-xl border border-border bg-card/85 p-5 backdrop-blur">
              <Icon className="size-6 text-primary" />
              <h3 className="mt-3 font-bold text-primary">{t(h)}</h3>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">{t(d)}</p>
              <ul className="mt-3 divide-y divide-border text-sm">
                {ship?.filter((r) => r.active && r.direction === dir).map((r) => (
                  <li key={r.id} className="py-2">
                    <div className="flex flex-wrap justify-between gap-2">
                      <Link to="/shipping/$id" params={{ id: r.id }} className="font-bold text-primary underline-offset-4 hover:underline">{lang === "fa" ? r.country_fa : r.country_en}</Link>
                      <span className="text-muted-foreground">{r.eta_min}–{r.eta_max} {t("days")} · {r.cost_toman != null ? formatMoney(Number(r.cost_toman), lang) : t("shipCostAsk")}</span>
                    </div>
                    {(lang === "fa" ? r.note_fa : r.note_en || r.note_fa) && <p className="mt-1 text-xs text-muted-foreground">{lang === "fa" ? r.note_fa : r.note_en || r.note_fa}</p>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{t("shipNote")} <Link to="/support" className="text-primary underline">{t("shipAsk")}</Link></p>
      </section>

      {storefrontSections.map((section) => (
        <section key={section.id} className="border-b border-border py-8">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="flex items-center gap-3 text-2xl font-bold">
              {section.id === "digital" ? <CreditCard className="size-7 text-primary" /> : <Package className="size-7 text-primary" />}
              {t(section.label)}
            </h2>
          </div>
          {section.groups.map((group) => {
            const groupCats = (cats ?? []).filter((c) => categoryGroup(c.storefront_group) === group);
            if (!groupCats.length) return null;
            return <div key={group} className="mx-auto max-w-6xl px-4 pt-8">
              <h3 className="border-b border-border pb-3 text-lg font-bold text-primary">{t(groupLabels[group])}</h3>
              {groupCats.map((c) => {
        const items = (products ?? []).filter((p) => p.category_id === c.id);
        return (
          <section key={c.id} className="py-6">
            <div className="flex flex-wrap items-center gap-4">
              {c.image_url && <img src={c.image_url} alt="" className="size-16 rounded-full border border-primary/40 object-cover shadow-gold" loading="lazy" />}
              {!c.image_url && <div className="flex size-14 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-primary">{group === "currency" ? <Banknote className="size-7" /> : group === "software" ? <KeyRound className="size-7" /> : group === "gold" ? <Coins className="size-7" /> : <CreditCard className="size-7" />}</div>}
              <div className="min-w-0 flex-1">
                <h4 className="text-lg font-bold">{lang === "fa" ? c.name_fa : c.name_en}</h4>
                {(lang === "fa" ? c.description_fa : c.description_en) && (
                  <p className="mt-1 line-clamp-2 text-sm leading-7 text-muted-foreground">{lang === "fa" ? c.description_fa : c.description_en}</p>
                )}
              </div>
              <Button variant="outline" asChild>
                <Link to="/shop" search={{ cat: c.id }}>
                  {t("viewAll")} <ArrowLeft className="size-4 rtl:rotate-0 ltr:rotate-180" />
                </Link>
              </Button>
            </div>
            {!items.length && <p className="mt-3 text-sm text-muted-foreground">{t("pendingSupply")}</p>}
            {items.length > 0 && (
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {items.map((p) => (
                  <Link key={p.sku} to="/buy/$sku" params={{ sku: p.sku }} search={{}} className="group overflow-hidden rounded-xl border border-border bg-card transition hover:border-primary/60">
                    {p.image_url && <img src={p.image_url} alt={lang === "fa" ? p.name_fa : p.name_en} className="aspect-square w-full object-cover" loading="lazy" />}
                    <div className="p-3">
                      <h3 className="text-sm font-semibold">{lang === "fa" ? p.name_fa : p.name_en}</h3>
                      {usd[p.sku] != null && <p className="tabular mt-1 text-xs text-muted-foreground" dir="ltr">${usd[p.sku]} ≈ {formatMoney(p.buy_price, lang)} {t("toman")}</p>}
                      {p.stock > 0 && Number(p.buy_price) > 0
                        ? <p className="tabular mt-1 text-sm font-bold text-primary">{formatMoney(p.buy_price, lang)} {t("toman")}</p>
                        : <p className="mt-1 inline-block rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">{t("catPending")}</p>}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        );
              })}
            </div>;
          })}
        </section>
      ))}
    </main>
  );
}
