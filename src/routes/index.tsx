import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, Info, Megaphone, KeyRound, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDate, formatMoney, useI18n } from "@/lib/i18n";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { MarketBoard } from "@/components/MarketBoard";
import heroImg from "@/assets/hero-vault.jpg";
import { categoriesQuery, useLivePrices } from "@/lib/prices";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "قیمت لحظه‌ای سکه بهار آزادی | Nili" },
      { name: "description", content: "قیمت زنده خرید و بازخرید سکه تمام، نیم، ربع و گرمی بهار آزادی و خرید امن آنلاین." },
      { property: "og:title", content: "قیمت لحظه‌ای سکه بهار آزادی" },
      { property: "og:description", content: "قیمت زنده سکه بهار آزادی و خرید امن با تحویل حضوری در شعبه." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { t, lang } = useI18n();
  const { data, isLoading } = useLivePrices();
  const { data: cats } = useQuery(categoriesQuery);
  const { data: ann } = useQuery({
    queryKey: ["announcement"],
    queryFn: async () => (await supabase.from("market").select("announcement_fa, announcement_en").eq("id", 1).single()).data,
    refetchInterval: 60_000,
  });
  const notice = lang === "fa" ? ann?.announcement_fa : ann?.announcement_en || ann?.announcement_fa;
  const open = data?.[0]?.sales_open ?? true;
  const nf = new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US", { maximumFractionDigits: 3 });
  const groups = [
    ...(cats ?? []).map((c) => ({ id: c.id, name: lang === "fa" ? c.name_fa : c.name_en, desc: lang === "fa" ? c.description_fa : c.description_en, img: c.image_url, items: (data ?? []).filter((p) => p.category_id === c.id) })),
    { id: "other", name: "", desc: null as string | null, img: null as string | null, items: (data ?? []).filter((p) => !cats?.some((c) => c.id === p.category_id)) },
  ].filter((g) => g.items.length > 0);

  return (
    <main>
      <section className="relative isolate overflow-hidden border-b border-border">
        <img src={heroImg} alt="" width={1920} height={912} className="absolute inset-0 -z-20 size-full object-cover object-left" />
        <div className="absolute inset-0 -z-10 bg-hero-overlay" />
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-12 md:pb-20 md:pt-20">
          <p className="mb-3 inline-block rounded-full border border-primary/40 bg-background/40 px-3 py-1 text-xs font-semibold text-primary backdrop-blur">{t("brand")}</p>
          <h1 className="text-gold-gradient max-w-2xl text-3xl font-extrabold leading-tight md:text-5xl">{t("heroTitle")}</h1>
          <p className="mt-3 max-w-xl text-muted-foreground">{t("heroSub")}</p>
          <Button variant="outline" className="mt-4" asChild><Link to="/assistant">{t("askAssistant")}</Link></Button>
          <div className="mt-6 flex flex-wrap gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5"><BadgeCheck className="size-4 text-primary" />{t("trust1")}</span>
            <span className="flex items-center gap-1.5"><KeyRound className="size-4 text-primary" />{t("trust2")}</span>
            <span className="flex items-center gap-1.5"><ShieldCheck className="size-4 text-primary" />{t("trust3")}</span>
          </div>
        </div>
      </section>

      <MarketBoard />
      {notice && (
        <section className="mx-auto max-w-6xl px-4 pb-6">
          <div role="status" className="flex gap-3 rounded-xl border border-primary/40 bg-card/85 p-4 shadow-gold backdrop-blur">
            <Megaphone className="mt-0.5 size-5 shrink-0 text-primary" />
            <div><p className="font-bold text-primary">{t("announcement")}</p><p className="mt-1 whitespace-pre-line text-sm leading-7">{notice}</p></div>
          </div>
        </section>
      )}
      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm">
            <span className={`size-2.5 rounded-full ${open ? "bg-success animate-pulse" : "bg-destructive"}`} />
            <span className="font-semibold">{open ? t("live") : t("paused")}</span>
          </div>
          {data?.[0] && (
            <span className="text-xs text-muted-foreground">{t("updated")}: {formatDate(data[0].updated_at, lang)}</span>
          )}
        </div>

        {isLoading && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-56 animate-pulse rounded-xl bg-card" />)}
          </div>
        )}
        {groups.map((g) => (
        <div key={g.id} className="mb-8">
        <div className="mb-3 flex items-center gap-3">{g.img && <img src={g.img} alt="" className="size-10 rounded-full object-cover" />}<div><h2 className="text-lg font-bold text-primary">{g.name}</h2>{g.desc && <p className="text-xs text-muted-foreground">{g.desc}</p>}</div></div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {g.items.map((p) => (
            <article key={p.sku} className="flex flex-col rounded-xl border border-border bg-card/85 p-5 shadow-gold backdrop-blur">
              {p.image_url && <img src={p.image_url} alt="" loading="lazy" className="mb-3 aspect-square w-full rounded-lg object-cover" />}
              <h3 className="font-bold">{lang === "fa" ? p.name_fa : p.name_en}</h3>
              <p className="text-xs text-muted-foreground">{nf.format(Number(p.weight_g))} {lang === "fa" ? "گرم" : "g"} · {lang === "fa" ? "عیار" : "fineness"} {nf.format(Number(p.fineness) * 1000)}</p>
              {(lang === "fa" ? p.description_fa : p.description_en) && <p className="mt-2 text-xs text-muted-foreground">{lang === "fa" ? p.description_fa : p.description_en}</p>}
              <div className="mt-4">
                <p className="text-xs text-muted-foreground">{t("buyPrice")}</p>
                <p className="tabular text-2xl font-extrabold text-primary">
                  {formatMoney(p.buy_price, lang)} <span className="text-sm font-medium">{t("toman")}</span>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("sellPrice")}: <span className="tabular">{formatMoney(p.sell_price, lang)}</span>
                </p>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                {p.stock > 0 ? `${t("stock")}: ${formatMoney(p.stock, lang)}` : t("outOfStock")}
              </p>
              <Button variant="gold" className="mt-4 w-full" disabled={!open || p.stock < 1} asChild={open && p.stock > 0}>
                {open && p.stock > 0 ? <Link to="/buy/$sku" params={{ sku: p.sku }}>{t("buy")}</Link> : <span>{t("buy")}</span>}
              </Button>
            </article>
          ))}
        </div>
        </div>
        ))}

        <details className="mt-6 rounded-xl border border-border bg-card p-4 text-sm">
          <summary className="flex cursor-pointer items-center gap-2 font-semibold"><Info className="size-4 text-primary" />{t("howPrice")}</summary>
          <p className="mt-2 text-muted-foreground">{t("howPriceBody")}</p>
        </details>
      </section>
    </main>
  );
}
