import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CryptoBuyDialog } from "@/components/CryptoBuyDialog";
import { CryptoBuyOrders } from '@/components/CryptoBuyOrders';
import { supabase } from "@/integrations/supabase/client";
import { formatMoney, useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/crypto")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Crypto Prices in USD & Toman | NileEcosystem.com" },
      { name: "description", content: "Live prices of crypto assets listed on OKX in USD and toman, with each token's network and contract, and buy requests." },
      { property: "og:title", content: "Crypto Prices in USD & Toman | NileEcosystem.com" },
      { property: "og:description", content: "Live prices of crypto assets listed on OKX in USD and toman, with each token's network and contract, and buy requests." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CryptoPage,
});

const usd = (n: number) => n >= 1 ? n.toLocaleString("en-US", { maximumFractionDigits: 2 }) : n.toPrecision(4);

function CryptoPage() {
  const { t, lang } = useI18n();
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(60);
  const qc = useQueryClient();
  useEffect(() => { fetch("/api/public/refresh-crypto", { method: "POST" }).then(()=>qc.invalidateQueries({queryKey:['crypto']})).catch(() => {}); }, [qc]);
  const { data: rate } = useQuery({ queryKey: ["usd-rate"], queryFn: async () => Number((await supabase.from("market").select("usd_rate").eq("id", 1).single()).data?.usd_rate ?? 0) });
  const { data } = useQuery({
    queryKey: ["crypto"], refetchInterval: 60000,
    queryFn: async () => (await supabase.from("crypto_assets").select("symbol,name,chain,contract,price_usd,open24h,updated_at").eq("enabled", true).eq('price_quote_basis','USD').order("sort").limit(1000)).data ?? [],
  });
  const list = useMemo(() => (data ?? []).filter((c) => !q || c.symbol.toLowerCase().includes(q.toLowerCase()) || c.name.toLowerCase().includes(q.toLowerCase())), [data, q]);
  const r = (rate ?? 0) + 20000;
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-bold">{t("cryptoTitle")}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{t("cryptoHelp")}</p>
      <Button variant="outline" className="mt-3" asChild><Link to="/crypto-sell">{t('csTitle')}</Link></Button>
      <Input className="my-4" placeholder={t("cryptoSearch")} value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="text-xs text-muted-foreground"><tr className="border-b border-border">
            <th className="p-3 text-start">{t("cryptoCoin")}</th><th className="p-3 text-start">USD</th><th className="p-3 text-start">{t("toman")}</th><th className="p-3 text-start">24h</th><th className="p-3"></th>
          </tr></thead>
          <tbody>
            {list.slice(0, limit).map((c) => {
              const p = Number(c.price_usd ?? 0), o = Number(c.open24h ?? 0), ch = o > 0 ? ((p - o) / o) * 100 : 0;
              return (
                <tr key={c.symbol} className="border-b border-border/60">
                  <td className="p-3"><div className="font-bold" dir="ltr">{c.symbol}</div>{c.name !== c.symbol && <div className="text-xs text-muted-foreground">{c.name}</div>}{c.contract && <div className="max-w-[160px] truncate text-[10px] text-muted-foreground" dir="ltr" title={c.contract}>{c.chain ? `${c.chain}: ` : ""}{c.contract}</div>}</td>
                  <td className="tabular p-3" dir="ltr">${usd(p)}</td>
                  <td className="tabular p-3">{rate ? formatMoney(Math.round(p * r), lang) : "…"}</td>
                  <td className={`tabular p-3 ${ch >= 0 ? "text-primary" : "text-destructive"}`} dir="ltr">{ch >= 0 ? "+" : ""}{ch.toFixed(2)}%</td>
                  <td className="p-3"><CryptoBuyDialog symbol={c.symbol} priceUsd={p} rate={rate ?? 0} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {list.length > limit && <Button variant="outline" className="mt-4 w-full" onClick={() => setLimit(limit + 100)}>{t("cryptoMore")}</Button>}
      <p className="mt-3 text-xs text-muted-foreground">{t("cryptoNote")}</p>
      <CryptoBuyOrders />
    </main>
  );
}
