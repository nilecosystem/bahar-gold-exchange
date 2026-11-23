import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { DollarSign } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatDate, formatMoney, useI18n } from "@/lib/i18n";
import { useLivePrices, useUsdPrices } from "@/lib/prices";

export const Route = createFileRoute("/rates")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Live USD Rate & History | NileEcosystem.com" },
      { name: "description", content: "Today's USD reference rate and its change history — the base for every toman price of NILE digital products and gift cards." },
      { property: "og:title", content: "Live USD Rate & History | NileEcosystem.com" },
      { property: "og:description", content: "Today's USD reference rate and its change history — the base for every toman price of NILE digital products and gift cards." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RatesPage,
});

function RatesPage() {
  const { t, lang } = useI18n();
  const { data: market } = useQuery({
    queryKey: ["market-rate"], refetchInterval: 60_000,
    queryFn: async () => (await supabase.from("market").select("usd_rate, updated_at, price_mode").eq("id", 1).single()).data,
  });
  const { data: hist } = useQuery({
    queryKey: ["rate-history"], refetchInterval: 60_000,
    queryFn: async () => (await supabase.from("rate_history").select("id, usd_rate, source, recorded_at").order("recorded_at", { ascending: false }).limit(2000)).data ?? [],
  });
  const { data: prices } = useLivePrices();
  const usd = useUsdPrices();
  // one point per day: the last recorded rate of that day
  const byDay = new Map<string, number>();
  [...(hist ?? [])].reverse().forEach((h) => byDay.set(h.recorded_at.slice(0, 10), Number(h.usd_rate)));
  const days = [...byDay.entries()].slice(-60);
  const pts = days.map(([, v]) => v);
  const min = Math.min(...pts), max = Math.max(...pts), span = max - min || 1;
  const x = (i: number) => (pts.length > 1 ? (i / (pts.length - 1)) * 100 : 50);
  const y = (v: number) => 38 - ((v - min) / span) * 36;
  const path = pts.map((v, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(v)}`).join(" ");
  const rate = Number(market?.usd_rate ?? 0);

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-10">
      <h1 className="flex items-center gap-2 text-2xl font-bold"><DollarSign className="size-6 text-primary" />{t("ratesTitle")}</h1>
      <section className="rounded-xl border border-border bg-card p-6">
        <p className="text-sm text-muted-foreground">{t("ratesLive")}</p>
        <p className="mt-1 text-3xl font-bold text-primary">{market ? formatMoney(Number(market.usd_rate), lang) : "…"}</p>
        {market && <p className="mt-1 text-xs text-muted-foreground">{formatDate(market.updated_at, lang)} · {market.price_mode === "live" ? t("ratesAuto") : t("ratesManual")}</p>}
        <p className="mt-4 text-sm text-muted-foreground">{t("ratesFormula")}</p>
      </section>
      {pts.length > 0 && (
        <section className="rounded-xl border border-border bg-card p-4">
          <h2 className="mb-2 font-semibold">{t("ratesDaily")}</h2>
          <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="h-44 w-full" aria-label={t("ratesDaily")}>
            <path d={path} fill="none" stroke="var(--primary)" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
            {pts.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r="0.8" fill="var(--primary)" />)}
          </svg>
          <div className="mt-1 flex justify-between text-xs text-muted-foreground" dir="ltr">
            <span>{days[0]?.[0]}</span><span>{formatMoney(min, lang)} – {formatMoney(max, lang)}</span><span>{days[days.length - 1]?.[0]}</span>
          </div>
        </section>
      )}
      <section className="rounded-xl border border-border bg-card">
        <h2 className="border-b border-border p-4 font-semibold">{t("ratesProducts")}</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-muted-foreground"><tr><th className="p-3 text-start">{t("product")}</th><th className="p-3 text-start">{t("pbUsd")}</th><th className="p-3 text-start">{t("toman")}</th></tr></thead>
            <tbody className="divide-y divide-border">
              {(prices ?? []).filter((p) => Number(p.buy_price) > 0).map((p) => {
                const d = usd[p.sku] ?? (rate ? Number(p.buy_price) / (rate + 20000) : 0);
                return (
                  <tr key={p.sku}>
                    <td className="p-3">{lang === "fa" ? p.name_fa : p.name_en}</td>
                    <td className="tabular p-3" dir="ltr">{usd[p.sku] != null ? `$${usd[p.sku]}` : d ? `≈ $${d.toFixed(2)}` : "—"}</td>
                    <td className="tabular p-3 font-bold text-primary">{formatMoney(p.buy_price, lang)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <section className="rounded-xl border border-border bg-card">
        <h2 className="border-b border-border p-4 font-semibold">{t("ratesHistory")}</h2>
        <ul className="divide-y divide-border">
          {(hist ?? []).map((h) => (
            <li key={h.id} className="flex justify-between p-3 text-sm">
              <span className="text-muted-foreground">{formatDate(h.recorded_at, lang)}</span>
              <b>{formatMoney(Number(h.usd_rate), lang)}</b>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
