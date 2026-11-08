import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bitcoin, Boxes, Code2, KeyRound, Newspaper, TrendingUp, TrendingDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatMoney, useI18n } from "@/lib/i18n";
import { getMarketNews } from "@/lib/news.functions";

export function HomeCryptoHero() {
  const { t, lang } = useI18n();
  const { data: rate = 0 } = useQuery({ queryKey: ["usd-rate"], queryFn: async () => Number((await supabase.from("market").select("usd_rate").eq("id", 1).single()).data?.usd_rate ?? 0) });
  const { data: coins = [] } = useQuery({
    queryKey: ["crypto-top"], refetchInterval: 60_000,
    queryFn: async () => (await supabase.from("crypto_assets").select("symbol,price_usd,open24h").eq("enabled", true).not("price_usd", "is", null).order("sort").limit(6)).data ?? [],
  });
  const cards: { icon: typeof Bitcoin; h: Parameters<typeof t>[0]; d: Parameters<typeof t>[0]; to: "/crypto" | "/support" | "/build" }[] = [
    { icon: Bitcoin, h: "cryptoCardCoins", d: "cryptoCardCoinsD", to: "/crypto" as const },
    { icon: Boxes, h: "cryptoCardToken", d: "cryptoCardTokenD", to: "/build" as const },
    { icon: Code2, h: "cryptoCardPlatform", d: "cryptoCardPlatformD", to: "/build" as const },
    { icon: KeyRound, h: "cryptoCardLicense", d: "cryptoCardLicenseD", to: "/support" as const },
  ];
  return (
    <section className="mx-auto max-w-6xl px-4 pt-8">
      <h2 className="text-gold-gradient text-2xl font-extrabold md:text-3xl">{t("cryptoHomeTitle")}</h2>
      <p className="mt-2 text-sm leading-7 text-muted-foreground">{t("cryptoHomeSub")}</p>
      {coins.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-6">
          {coins.map((c) => {
            const p = Number(c.price_usd), ch = c.open24h ? ((p - Number(c.open24h)) / Number(c.open24h)) * 100 : 0;
            return (
              <Link key={c.symbol} to="/crypto" className="rounded-lg border border-border bg-card/85 p-3 backdrop-blur">
                <div className="flex items-center justify-between font-bold"><span>{c.symbol}</span>
                  <span className={`flex items-center gap-1 text-xs ${ch >= 0 ? "text-primary" : "text-destructive"}`}>{ch >= 0 ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}{ch.toFixed(2)}%</span></div>
                <div className="mt-1 text-xs text-muted-foreground" dir="ltr">${p.toLocaleString("en-US", { maximumFractionDigits: p < 1 ? 6 : 2 })}</div>
                {rate > 0 && <div className="mt-1 text-xs">{formatMoney(Math.round(p * (rate + 20000)), lang)}</div>}
              </Link>
            );
          })}
        </div>
      )}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
        {cards.map(({ icon: Icon, h, d, to }) => (
          <Link key={h} to={to} className="rounded-xl border border-border bg-card/85 p-4 backdrop-blur transition-colors hover:border-primary/60">
            <Icon className="size-7 text-primary" />
            <p className="mt-2 font-bold">{t(h)}</p>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">{t(d)}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function HomeNews() {
  const { t, lang } = useI18n();
  const { data = [], isLoading } = useQuery({
    queryKey: ["market-news", lang], staleTime: 30 * 60_000, refetchInterval: 60 * 60_000,
    queryFn: () => getMarketNews({ data: { lang } }),
  });
  const topics = [["crypto", "newsCrypto"], ["gold", "newsGold"], ["fx", "newsFx"]] as const;
  return (
    <section className="mx-auto max-w-6xl px-4 pt-8">
      <h2 className="flex items-center gap-3 text-2xl font-bold"><Newspaper className="size-7 text-primary" />{t("newsTitle")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t("newsSub")}</p>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {topics.map(([k, label]) => (
          <div key={k} className="rounded-xl border border-border bg-card/85 p-4 backdrop-blur">
            <p className="font-bold text-primary">{t(label)}</p>
            <ul className="mt-2 space-y-3">
              {isLoading && <li className="text-sm text-muted-foreground">…</li>}
              {!isLoading && !data.some((i) => i.topic === k) && <li className="text-sm text-muted-foreground">{t("newsEmpty")}</li>}
              {data.filter((i) => i.topic === k).slice(0, 5).map((i) => (
                <li key={i.link}>
                  <a href={i.link} target="_blank" rel="noopener noreferrer" className="text-sm leading-6 hover:text-primary">{i.title}</a>
                  <p className="text-xs text-muted-foreground">{i.source}{i.date && ` · ${new Date(i.date).toLocaleDateString(lang === "fa" ? "fa-IR" : "en-US")}`}</p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
