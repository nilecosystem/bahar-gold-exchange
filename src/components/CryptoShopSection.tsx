import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CryptoBuyDialog } from "@/components/CryptoBuyDialog";
import { useI18n } from "@/lib/i18n";

/** Reuses the existing server-priced crypto order and payment flow. */
export function CryptoShopSection() {
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const { data: rate = 0 } = useQuery({ queryKey: ["usd-rate"], queryFn: async () => Number((await supabase.from("market").select("usd_rate").eq("id", 1).single()).data?.usd_rate ?? 0) });
  const { data: coins = [] } = useQuery({ queryKey: ["crypto-shop", search], queryFn: async () => {
    let query = supabase.from("crypto_assets").select("symbol,name,price_usd,updated_at").eq("enabled", true).eq("price_quote_basis", "USD").gt("price_usd", 0).order("sort").order("symbol").limit(24);
    const term = search.trim().replace(/[^a-zA-Z0-9 ]/g, "");
    if (term) query = query.ilike("symbol", `%${term}%`);
    const { data, error } = await query; if (error) throw error; return data ?? [];
  } });
  return <section id="crypto-shop" className="mt-10 border-t border-border pt-6"><h2 className="text-2xl font-bold text-primary">{t("cryptoShopTitle")}</h2><p className="mt-2 text-sm text-muted-foreground">{t("cryptoShopSub")}</p>
    <Input className="my-4" aria-label={t("cryptoSearch")} placeholder={t("cryptoSearch")} value={search} onChange={(e) => setSearch(e.target.value)} />
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{coins.map((coin) => <article key={coin.symbol} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4"><div><h3 className="font-bold">{coin.symbol}</h3><p className="text-xs text-muted-foreground">{coin.name}</p><p className="mt-2 font-mono">${Number(coin.price_usd).toLocaleString("en-US", { maximumSignificantDigits: 8 })}</p></div><CryptoBuyDialog symbol={coin.symbol} priceUsd={Number(coin.price_usd)} rate={rate} /></article>)}</div>
    <Button className="mt-4" variant="outline" asChild><Link to="/crypto">{t("nhAllCoins")}</Link></Button>
  </section>;
}
