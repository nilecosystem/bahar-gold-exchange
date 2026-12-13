import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatDate, hasKey, useI18n, type DictKey } from "@/lib/i18n";

type Item = { key: string; group: "gold" | "coin" | "fx" | "crypto"; price: number; unit: "toman" | "usd"; change: number | null };
const GROUPS = ["gold", "coin", "fx", "crypto"] as const;

/** Live board of gold, coin, currency and crypto rates (reference snapshot refreshed every 5 minutes). */
export function MarketBoard() {
  const { t, lang } = useI18n();
  const { data } = useQuery({
    queryKey: ["board"],
    queryFn: async () => (await supabase.from("market").select("board, live_fetched_at").eq("id", 1).single()).data,
    refetchInterval: 60_000,
  });
  const items = (data?.board ?? []) as Item[];
  if (items.length === 0) return null;
  const fmt = (n: number, unit: Item["unit"]) =>
    new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US", { maximumFractionDigits: unit === "usd" && n < 10 ? 4 : unit === "usd" ? 2 : 0 }).format(n);
  return (
    <section className="mx-auto max-w-7xl px-4 pb-10 sm:px-6">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-gradient-gold text-xl font-semibold">{t("boardTitle")}</h2>
        {data?.live_fetched_at && <span className="text-xs text-muted-foreground">{formatDate(data.live_fetched_at, lang)}</span>}
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {GROUPS.filter((g) => items.some((i) => i.group === g && hasKey(`bi_${i.key}`))).map((g) => (
          <div key={g} className="card-panel p-5">
            <h3 className="mb-3 font-sans text-xs font-semibold uppercase tracking-[0.2em] text-primary">{t(`board_${g}` as DictKey)}</h3>
            <ul className="space-y-2 text-sm">
              {items.filter((i) => i.group === g && hasKey(`bi_${i.key}`)).map((i) => (
                <li key={i.key} className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">{t(`bi_${i.key}` as DictKey)}</span>
                  <span className="tabular font-semibold text-foreground">
                    {i.unit === "usd" && "$"}{fmt(i.price, i.unit)}
                    {i.change !== null && (
                      <span dir="ltr" className={`ms-1.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${i.change >= 0 ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"}`}>
                        {i.change >= 0 ? "+" : ""}{i.change.toFixed(2)}%
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{t("boardNote")}</p>
    </section>
  );
}
