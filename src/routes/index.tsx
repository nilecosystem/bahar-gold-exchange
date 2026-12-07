import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ExternalLink, Megaphone, Newspaper, PlayCircle, ShoppingBag, Sparkles, TrendingDown, TrendingUp, Youtube } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatMoney, useI18n, type DictKey } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { categoriesQuery, useLivePrices, useUsdPrices } from "@/lib/prices";
import { getMarketNews } from "@/lib/news.functions";
import { useUser } from "@/lib/auth";
import { CommercePrice, Consultation } from "@/components/CommercePrice";
import { TokenArt, TokenFacts, iconFor } from "@/components/NileToken";
import { landingSettingsQuery, pick, useLandingItems, useSectionOrder, youtubeEmbed } from "@/lib/landing";
import { SHOPIFY_BRANCH_URL } from "@/lib/ecosystem";
import cryptoImg from "@/assets/bg-crypto-gold.jpg";
import goldImg from "@/assets/hero-vault.jpg";
import fxImg from "@/assets/store-collection.jpg";
import { InvestmentPlanArt } from '@/components/InvestmentPlanArt';
import { NileCollections } from '@/components/NileCollections';

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Nile Ecosystems | Digital Finance & Marketplace" },
      { name: "description", content: "NILE Token, live crypto market, investment plans, staking & liquidity and the NILE digital marketplace in one ecosystem." },
      { property: "og:title", content: "Nile Ecosystems | Digital Finance & Marketplace" },
      { property: "og:description", content: "NILE Token, live crypto prices, investment plans and a digital marketplace — NileEcosystem.com." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const wrap = "mx-auto max-w-6xl px-4";
const sectionCls = "py-12 md:py-16";

function SectionHead({ kicker, title, sub, id }: { kicker?: string; title: string; sub?: string; id?: string }) {
  return (
    <div id={id} className="scroll-mt-24">
      {kicker && <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald">{kicker}</p>}
      <h2 className="text-gold-gradient mt-1 text-2xl font-extrabold md:text-4xl">{title}</h2>
      {sub && <p className="mt-2 max-w-3xl text-sm leading-7 text-muted-foreground">{sub}</p>}
    </div>
  );
}

function Home() {
  const order = useSectionOrder("home");
  const blocks: Record<string, () => React.ReactNode> = {
    hero: () => <Hero />, token: () => <TokenIntro />, docs: () => <Docs />, market: () => <Market />,
    plans: () => <Plans />, staking: () => <Staking />, store: () => <Store />, news: () => <News />, cta: () => <Cta />,
  };
  return <main>{order.map((k) => <div key={k}>{blocks[k]?.()}{k === "hero" && <Announcement />}</div>)}</main>;
}

function Announcement() {
  const { t, lang } = useI18n();
  const { data: ann } = useQuery({
    queryKey: ["announcement"], refetchInterval: 60_000,
    queryFn: async () => (await supabase.from("market").select("announcement_fa, announcement_en").eq("id", 1).single()).data,
  });
  const notice = pick(lang, ann?.announcement_fa, ann?.announcement_en);
  if (!notice) return null;
  return (
    <div className={`${wrap} pt-6`}>
      <div role="status" className="glass flex gap-3 rounded-xl border border-primary/40 p-4">
        <Megaphone className="mt-0.5 size-5 shrink-0 text-primary" />
        <div><p className="font-bold text-primary">{t("announcement")}</p><p className="mt-1 whitespace-pre-line text-sm leading-7">{notice}</p></div>
      </div>
    </div>
  );
}

function Hero() {
  const { t, lang } = useI18n();
  const highlights = useLandingItems()("hero_highlight");
  return (
    <section className="relative isolate overflow-hidden border-b border-emerald/30">
      <div className="bg-nile-hero absolute inset-0 -z-10" />
      <div className={`${wrap} grid items-center gap-8 py-12 md:grid-cols-2 md:py-20`}>
        <div className="order-2 text-center md:order-1 md:text-start">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/50 px-4 py-1 text-xs font-bold tracking-[0.25em] text-primary"><Sparkles className="size-3.5" />{t("nhHeroKicker")}</p>
          <h1 className="text-gold-gradient mt-4 text-4xl font-black leading-tight md:text-6xl">{t("nhHeroTitle")}</h1>
          <p className="mx-auto mt-4 max-w-xl leading-8 text-muted-foreground md:mx-0">{t("nhHeroSub")}</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3 md:justify-start">
            <Button size="lg" variant="gold" asChild><Link to="/" hash="nile-token">{t("nhExplore")} <ArrowRight className="size-4 rtl:rotate-180" /></Link></Button>
            <Button size="lg" variant="outline" className="border-emerald/60" asChild><Link to="/presale">{t("nhJoinPresale")}</Link></Button>
          </div>
        </div>
        <div className="order-1 flex justify-center md:order-2">
          <div className="relative">
            <div className="absolute inset-6 -z-10 rounded-full bg-emerald/25 blur-3xl" />
            <TokenArt eager className="animate-float w-64 drop-shadow-2xl sm:w-80 md:w-[26rem]" />
          </div>
        </div>
      </div>
      {highlights.length > 0 && (
        <div className="border-t border-border/60 bg-background/40">
          <ul className={`${wrap} grid grid-cols-2 gap-4 py-5 md:grid-cols-4`}>
            {highlights.map((h) => {
              const Icon = iconFor(h.icon);
              return (
                <li key={h.id} className="flex min-w-0 items-center gap-3">
                  <Icon className="size-8 shrink-0 text-primary" />
                  <div className="min-w-0"><p className="text-sm font-bold leading-5">{pick(lang, h.title_fa, h.title_en)}</p><p className="text-xs leading-5 text-muted-foreground">{pick(lang, h.body_fa, h.body_en)}</p></div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

function TokenIntro() {
  const { t, lang } = useI18n();
  const points = useLandingItems()("token_point");
  return (
    <section className={`${sectionCls} border-b border-border`}>
      <div className={`${wrap} grid items-center gap-10 md:grid-cols-[2fr_3fr]`}>
        <div className="hidden justify-center md:flex"><TokenArt className="w-72 drop-shadow-2xl" /></div>
        <div className="min-w-0">
          <SectionHead id="nile-token" kicker={t("nhTokenKicker")} title={t("nhTokenTitle")} sub={t("nhTokenSub")} />
          <div className="mt-6"><TokenFacts /></div>
          {points.length > 0 && <ul className="mt-5 space-y-2 text-sm leading-7">{points.map((p) => <li key={p.id} className="flex gap-2"><span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-emerald" />{pick(lang, p.title_fa, p.title_en)}</li>)}</ul>}
          <div className="mt-6 flex flex-wrap gap-3">
            <Button variant="gold" asChild><Link to="/presale" hash="token-info">{t("nhExplore")}</Link></Button>
            <Button variant="outline" asChild><Link to="/presale">{t("nhViewPresale")}</Link></Button>
          </div>
          <p className="mt-4 text-xs leading-6 text-muted-foreground">{t("nhTokenNote")}</p>
        </div>
      </div>
    </section>
  );
}

function Docs() {
  const { t, lang } = useI18n();
  const docs = useLandingItems()("doc");
  return (
    <section className={`${sectionCls} border-b border-border`}>
      <div className={wrap}>
        <SectionHead title={t("nhDocsTitle")} sub={t("nhDocsSub")} />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {docs.map((d) => {
            const Icon = iconFor(d.icon);
            const published = d.status === "published";
            const card = (
              <>
                <Icon className="size-8 text-primary" />
                <h3 className="mt-3 font-bold">{pick(lang, d.title_fa, d.title_en)}</h3>
                <p className="mt-1 flex-1 text-sm leading-6 text-muted-foreground">{pick(lang, d.body_fa, d.body_en)}</p>
                <span className={`mt-4 inline-flex w-fit rounded-full px-2.5 py-0.5 text-xs ${published ? "bg-emerald/15 text-emerald" : "bg-muted text-muted-foreground"}`}>{published ? t("nhDocPublished") : t("nhDocPending")}</span>
              </>
            );
            const cls = "glass flex h-full flex-col rounded-2xl border border-border p-5 transition hover:border-primary/60";
            if (!d.href) return <div key={d.id} className={cls}>{card}</div>;
            return /^https?:\/\//.test(d.href)
              ? <a key={d.id} href={d.href} target="_blank" rel="noopener noreferrer" className={cls}>{card}</a>
              : <a key={d.id} href={d.href} className={cls}>{card}</a>;
          })}
        </div>
      </div>
    </section>
  );
}

function Market() {
  const { t, lang } = useI18n();
  const { data: rate = 0 } = useQuery({ queryKey: ["usd-rate"], queryFn: async () => Number((await supabase.from("market").select("usd_rate").eq("id", 1).single()).data?.usd_rate ?? 0) });
  const { data: coins = [] } = useQuery({
    queryKey: ["crypto-home-board"], refetchInterval: 60_000,
    queryFn: async () => (await supabase.from("crypto_assets").select("symbol,name,price_usd,open24h").eq("enabled", true).not("price_usd", "is", null).order("sort").limit(10)).data ?? [],
  });
  return (
    <section className={`${sectionCls} border-b border-border`}>
      <div className={wrap}>
        <SectionHead title={t("nhMarketTitle")} sub={t("nhMarketSub")} />
        <div className="glass mt-6 overflow-x-auto rounded-2xl border border-border">
          <table className="w-full min-w-[520px] text-sm">
            <thead className="text-xs text-muted-foreground"><tr className="border-b border-border">
              <th className="p-3 text-start font-medium">{t("nhAsset")}</th><th className="p-3 text-end font-medium">{t("nhPrice")}</th>
              <th className="p-3 text-end font-medium">{t("nh24h")}</th><th className="p-3 text-end font-medium">{t("nhToman")}</th></tr></thead>
            <tbody>
              {coins.length === 0 && <tr><td colSpan={4} className="p-4 text-center text-muted-foreground">{t("nhMarketEmpty")}</td></tr>}
              {coins.map((c) => {
                const p = Number(c.price_usd), ch = c.open24h ? ((p - Number(c.open24h)) / Number(c.open24h)) * 100 : 0;
                return (
                  <tr key={c.symbol} className="border-b border-border/60 last:border-0">
                    <td className="p-3"><Link to="/crypto" className="font-bold hover:text-primary">{c.symbol}</Link> <span className="text-xs text-muted-foreground">{c.name}</span></td>
                    <td className="tabular p-3 text-end" dir="ltr">${p.toLocaleString("en-US", { maximumFractionDigits: p < 1 ? 6 : 2 })}</td>
                    <td className={`tabular p-3 text-end ${ch >= 0 ? "text-success" : "text-destructive"}`}><span className="inline-flex items-center gap-1" dir="ltr">{ch >= 0 ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}{ch.toFixed(2)}%</span></td>
                    <td className="tabular p-3 text-end">{rate > 0 ? formatMoney(Math.round(p * (rate + 20000)), lang) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button variant="gold" asChild><Link to="/crypto">{t("nhAllCoins")}</Link></Button>
          <Button variant="outline" asChild><Link to="/rates">{t("nhRates")}</Link></Button>
        </div>
      </div>
    </section>
  );
}

const planQuery = { queryKey: ["invest-plans"], queryFn: async () => (await supabase.from("invest_plans").select("*").eq("active", true).order("sort")).data ?? [] };

function Plans() {
  const { t, lang } = useI18n();
  const { data: plans = [] } = useQuery(planQuery);
  return (
    <section className={`${sectionCls} border-b border-border`}>
      <div className={wrap}>
        <SectionHead title={t("nhPlansTitle")} sub={t("nhPlansSub")} />
        {plans.length === 0 && <p className="glass mt-6 rounded-xl border border-border p-4 text-sm text-muted-foreground">{t("nhPlansEmpty")}</p>}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {plans.slice(0, 6).map((p) => (
            <Link key={p.id} to="/invest" className="glass overflow-hidden rounded-lg border border-border transition hover:border-emerald/60">
              <InvestmentPlanArt image={p.image_url} logo={p.logo_url} asset={p.asset} />
              <div className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0"><p className="text-xs text-emerald">{t(`ivK_${p.kind}` as DictKey)}</p><h3 className="mt-1 font-bold">{pick(lang, p.name_fa, p.name_en)}</h3></div>
                <span className="shrink-0 rounded-full border border-primary/50 px-2 py-0.5 text-xs font-bold text-primary">{p.asset}</span>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
                <div><dt className="text-xs text-muted-foreground">{t("ivApy")}</dt><dd className="tabular text-lg font-extrabold text-primary">{p.apy_pct != null ? `${Number(p.apy_pct).toFixed(2)}%` : "—"}</dd></div>
                <div><dt className="text-xs text-muted-foreground">{t("ivLock")}</dt><dd className="font-bold">{p.lock_days ? `${p.lock_days} ${t("days")}` : t("nhFlexible")}</dd></div>
              </dl>
              {p.platform && <p className="mt-3 text-xs text-muted-foreground">{p.platform}</p>}
              </div>
            </Link>
          ))}
        </div>
        <Button className="mt-5" variant="gold" asChild><Link to="/invest">{t("nhAllPlans")}</Link></Button>
      </div>
    </section>
  );
}

function Staking() {
  const { t } = useI18n();
  const { data: plans = [] } = useQuery(planQuery);
  const kinds = ["staking", "farming", "lp_v3", "lp_v2"] as const;
  return (
    <section className={`${sectionCls} border-b border-border`}>
      <div className={wrap}>
        <SectionHead title={t("nhStakeTitle")} sub={t("nhStakeSub")} />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kinds.map((k, i) => (
            <Link key={k} to="/invest" className="glass group relative overflow-hidden rounded-2xl border border-border p-5 transition hover:border-primary/60">
              <span className="absolute end-4 top-3 text-5xl font-black text-primary/15">{i + 1}</span>
              <h3 className="text-lg font-bold text-primary">{t(`ivK_${k}`)}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{t(`ivD_${k}` as DictKey)}</p>
              <p className="mt-4 text-xs"><b className="text-emerald">{plans.filter((p) => p.kind === k).length}</b> {t("nhActivePlans")}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function Store() {
  const { t, lang } = useI18n();
  const { data: cats = [] } = useQuery(categoriesQuery);
  const { data: products = [] } = useLivePrices();
  const usd = useUsdPrices();
  const featured = products.filter((p) => p.image_url && p.stock > 0 && Number(p.buy_price) > 0).slice(0, 8);
  return (
    <section className={`${sectionCls} border-b border-border`}>
      <div className={wrap}>
        <SectionHead title={t("nhStoreTitle")} sub={t("nhStoreSub")} />
        <div className="mt-5 flex flex-wrap gap-2">
          {cats.filter((c) => products.some((p) => p.category_id === c.id)).slice(0, 10).map((c) => (
            <Link key={c.id} to="/shop" search={{ cat: c.id }} className="flex items-center gap-2 rounded-full border border-border bg-card/70 py-1 pe-3 ps-1 text-sm hover:border-primary/60">
              {c.image_url ? <img src={c.image_url} alt="" className="size-7 rounded-full object-cover" loading="lazy" /> : <ShoppingBag className="size-5 text-primary" />}
              {pick(lang, c.name_fa, c.name_en)}
            </Link>
          ))}
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {featured.map((p) => (
            <div key={p.sku} className="glass group overflow-hidden rounded-2xl border border-border transition hover:-translate-y-1 hover:border-primary/60">
              <Link to="/buy/$sku" params={{ sku: p.sku }} search={{}}>
                <img src={p.image_url!} alt={pick(lang, p.name_fa, p.name_en)} className="aspect-square w-full object-cover" loading="lazy" />
                <div className="p-3"><h3 className="line-clamp-2 text-sm font-semibold">{pick(lang, p.name_fa, p.name_en)}</h3><CommercePrice usd={usd[p.sku]} toman={Number(p.buy_price)} /></div>
              </Link>
              <div className="px-3 pb-3"><Consultation /></div>
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button size="lg" variant="gold" asChild><Link to="/shop">{t("nhVisitStore")}</Link></Button>
          <Button size="lg" variant="outline" asChild><a href={SHOPIFY_BRANCH_URL} target="_blank" rel="noopener noreferrer">{t("nhShopify")} <ExternalLink className="size-4" /></a></Button>
        </div>
        <NileCollections />
      </div>
    </section>
  );
}

function News() {
  const { t, lang } = useI18n();
  const media = useLandingItems()("media");
  const { data: settings } = useQuery(landingSettingsQuery);
  const { data: news = [], isLoading } = useQuery({
    queryKey: ["market-news", lang], staleTime: 30 * 60_000, refetchInterval: 60 * 60_000,
    queryFn: () => getMarketNews({ data: { lang } }),
  });
  const img = { crypto: cryptoImg, gold: goldImg, fx: fxImg } as const;
  const label = { crypto: "newsCrypto", gold: "newsGold", fx: "newsFx" } as const;
  const picks = (["crypto", "gold", "fx"] as const).flatMap((k) => news.filter((n) => n.topic === k).slice(0, 2));
  return (
    <section className={`${sectionCls} border-b border-border`}>
      <div className={wrap}>
        <SectionHead title={t("nhNewsTitle")} sub={t("nhNewsSub")} />
        <h3 className="mt-8 flex items-center gap-2 font-bold"><PlayCircle className="size-5 text-emerald" />{t("nhMediaTitle")}</h3>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          {media.map((m) => {
            const embed = youtubeEmbed(m.href);
            return (
              <article key={m.id} className="glass overflow-hidden rounded-2xl border border-border">
                {embed ? (
                  <iframe src={embed} title={pick(lang, m.title_fa, m.title_en)} className="aspect-video w-full" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
                ) : (
                  <a href={m.href || settings?.youtube_url || "#"} target="_blank" rel="noopener noreferrer" className="relative grid aspect-video place-items-center overflow-hidden">
                    {m.image_url ? <img src={m.image_url} alt="" className="absolute inset-0 size-full object-cover" loading="lazy" /> : <TokenArt className="absolute inset-0 m-auto h-4/5 w-auto opacity-60" />}
                    <Youtube className="relative size-14 text-destructive drop-shadow-lg" />
                  </a>
                )}
                <div className="p-4"><p className="text-xs text-emerald">{t("nhVideo")}</p><h4 className="mt-1 font-bold">{pick(lang, m.title_fa, m.title_en)}</h4><p className="mt-1 text-sm text-muted-foreground">{pick(lang, m.body_fa, m.body_en)}</p></div>
              </article>
            );
          })}
          {media.length === 0 && <p className="text-sm text-muted-foreground">{t("nhMediaSoon")}</p>}
        </div>
        {settings?.youtube_url && <Button className="mt-4" variant="outline" asChild><a href={settings.youtube_url} target="_blank" rel="noopener noreferrer"><Youtube className="size-4" />{t("nhChannels")}</a></Button>}

        <h3 className="mt-10 flex items-center gap-2 font-bold"><Newspaper className="size-5 text-emerald" />{t("newsTitle")}</h3>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {isLoading && <p className="text-sm text-muted-foreground">…</p>}
          {!isLoading && picks.length === 0 && <p className="text-sm text-muted-foreground">{t("newsEmpty")}</p>}
          {picks.map((n) => (
            <a key={n.link} href={n.link} target="_blank" rel="noopener noreferrer" className="glass group overflow-hidden rounded-2xl border border-border transition hover:border-primary/60">
              <div className="relative h-32 overflow-hidden"><img src={img[n.topic]} alt="" className="size-full object-cover transition group-hover:scale-105" loading="lazy" /><span className="absolute start-3 top-3 rounded-full bg-background/80 px-2 py-0.5 text-xs font-bold text-primary">{t(label[n.topic])}</span></div>
              <div className="p-4"><h4 className="line-clamp-3 text-sm font-semibold leading-6">{n.title}</h4><p className="mt-2 text-xs text-muted-foreground">{n.source}{n.date && ` · ${new Date(n.date).toLocaleDateString(lang === "fa" ? "fa-IR" : "en-US")}`}</p></div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

function Cta() {
  const { t } = useI18n();
  const { user } = useUser();
  return (
    <section className={sectionCls}>
      <div className={wrap}>
        <div className="glass relative overflow-hidden rounded-3xl border border-primary/40 p-8 text-center shadow-gold md:p-14">
          <div className="bg-nile-hero absolute inset-0 -z-10 opacity-70" />
          <h2 className="text-gold-gradient text-3xl font-black md:text-5xl">{t("nhCtaTitle")}</h2>
          <p className="mx-auto mt-3 max-w-2xl leading-8 text-muted-foreground">{t("nhCtaSub")}</p>
          <Button size="lg" variant="gold" className="mt-6" asChild>{user ? <Link to="/account">{t("nhCtaSigned")}</Link> : <Link to="/auth">{t("nhCtaBtn")}</Link>}</Button>
        </div>
      </div>
    </section>
  );
}
