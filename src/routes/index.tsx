import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, Info, KeyRound, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDate, formatMoney, useI18n } from "@/lib/i18n";
import { useLivePrices } from "@/lib/prices";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "قیمت لحظه‌ای سکه بهار آزادی | Bahar Coin" },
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
  const open = data?.[0]?.sales_open ?? true;

  return (
    <main>
      <section className="bg-gradient-hero">
        <div className="mx-auto max-w-6xl px-4 pb-8 pt-10 md:pt-16">
          <h1 className="max-w-2xl text-3xl font-extrabold leading-tight md:text-5xl">{t("heroTitle")}</h1>
          <p className="mt-3 max-w-xl text-muted-foreground">{t("heroSub")}</p>
          <Button variant="outline" className="mt-4" asChild><Link to="/assistant">{t("askAssistant")}</Link></Button>
          <div className="mt-6 flex flex-wrap gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5"><BadgeCheck className="size-4 text-primary" />{t("trust1")}</span>
            <span className="flex items-center gap-1.5"><KeyRound className="size-4 text-primary" />{t("trust2")}</span>
            <span className="flex items-center gap-1.5"><ShieldCheck className="size-4 text-primary" />{t("trust3")}</span>
          </div>
        </div>
      </section>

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

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {isLoading &&
            Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-56 animate-pulse rounded-xl bg-card" />)}
          {data?.map((p) => (
            <article key={p.sku} className="flex flex-col rounded-xl border border-border bg-card p-5">
              <h2 className="font-bold">{lang === "fa" ? p.name_fa : p.name_en}</h2>
              <p className="text-xs text-muted-foreground">{new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US", { maximumFractionDigits: 3 }).format(Number(p.weight_g))} {lang === "fa" ? "گرم" : "g"} · {lang === "fa" ? "عیار ۹۰۰" : "900 fine"}</p>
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

        <details className="mt-6 rounded-xl border border-border bg-card p-4 text-sm">
          <summary className="flex cursor-pointer items-center gap-2 font-semibold"><Info className="size-4 text-primary" />{t("howPrice")}</summary>
          <p className="mt-2 text-muted-foreground">{t("howPriceBody")}</p>
        </details>
      </section>
    </main>
  );
}
