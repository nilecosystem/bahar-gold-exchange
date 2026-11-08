import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { DollarSign } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatDate, formatMoney, useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/rates")({
  head: () => ({
    meta: [
      { title: "نرخ زنده دلار و تاریخچه | Nili" },
      { name: "description", content: "نرخ لحظه‌ای دلار و تاریخچهٔ تغییرات آن در فروشگاه نیلی؛ مبنای محاسبهٔ قیمت تومانی محصولات." },
      { property: "og:title", content: "نرخ زنده دلار و تاریخچه | Nili" },
      { property: "og:description", content: "نرخ لحظه‌ای دلار و تاریخچهٔ نرخ‌ها، مبنای قیمت تومانی محصولات نیلی." },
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
    queryFn: async () => (await supabase.from("rate_history").select("id, usd_rate, source, recorded_at").order("recorded_at", { ascending: false }).limit(200)).data ?? [],
  });
  const pts = [...(hist ?? [])].reverse().map((h) => Number(h.usd_rate));
  const min = Math.min(...pts), max = Math.max(...pts), span = max - min || 1;
  const path = pts.map((v, i) => `${i === 0 ? "M" : "L"}${pts.length > 1 ? (i / (pts.length - 1)) * 100 : 50},${38 - ((v - min) / span) * 36}`).join(" ");

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-10">
      <h1 className="flex items-center gap-2 text-2xl font-bold"><DollarSign className="size-6 text-primary" />{t("ratesTitle")}</h1>
      <section className="rounded-xl border border-border bg-card p-6">
        <p className="text-sm text-muted-foreground">{t("ratesLive")}</p>
        <p className="mt-1 text-3xl font-bold text-primary">{market ? formatMoney(Number(market.usd_rate), lang) : "…"}</p>
        {market && <p className="mt-1 text-xs text-muted-foreground">{formatDate(market.updated_at, lang)} · {market.price_mode === "live" ? t("ratesAuto") : t("ratesManual")}</p>}
        <p className="mt-4 text-sm text-muted-foreground">{t("ratesFormula")}</p>
      </section>
      {pts.length > 1 && (
        <section className="rounded-xl border border-border bg-card p-4">
          <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="h-40 w-full" aria-label={t("ratesHistory")}>
            <path d={path} fill="none" stroke="var(--primary)" strokeWidth="0.6" vectorEffect="non-scaling-stroke" />
          </svg>
        </section>
      )}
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
