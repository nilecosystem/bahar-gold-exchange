import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ExternalLink,
  Megaphone,
  Newspaper,
  PlayCircle,
  ShoppingBag,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Youtube,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatMoney, useI18n, type DictKey } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { categoriesQuery, useLivePrices, useUsdPrices } from "@/lib/prices";
import { getMarketNews } from "@/lib/news.functions";
import { useUser } from "@/lib/auth";
import { CommercePrice, Consultation } from "@/components/CommercePrice";
import { TokenArt, iconFor } from "@/components/NileToken";
import { landingSettingsQuery, pick, useLandingItems, useSectionOrder, youtubeEmbed } from "@/lib/landing";
import { SHOPIFY_BRANCH_URL } from "@/lib/ecosystem";
import cryptoImg from "@/assets/bg-crypto-gold.jpg";
import goldImg from "@/assets/hero-vault.jpg";
import fxImg from "@/assets/store-collection.jpg";
import { publicTokensQuery, documentsQuery, tokenSlug } from "@/lib/tokens";
import { TokenImage, TokenFactsCard, TokenStatusBadge, DocumentList } from "@/components/TokenCards";
import { NileCollections } from "@/components/NileCollections";
import { Notice } from "@/components/LuxuryBlocks";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Nile Ecosystems | Digital Finance & Marketplace" },
      {
        name: "description",
        content: "BTCBR and NILE token profiles, documents, live crypto prices and the digital marketplace.",
      },
      { property: "og:title", content: "Nile Ecosystems | Digital Finance & Marketplace" },
      {
        property: "og:description",
        content: "BTCBR and NILE token profiles, published documents and a digital marketplace — NileEcosystem.com.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const wrap = "mx-auto max-w-7xl px-4 sm:px-6";
const sectionCls = "py-14 md:py-20";

function SectionHead({ kicker, title, sub, id }: { kicker?: string; title: string; sub?: string; id?: string }) {
  return (
    <div id={id} className="max-w-3xl scroll-mt-24 space-y-2.5">
      {kicker && <p className="text-xs font-semibold uppercase tracking-[0.26em] text-electric">{kicker}</p>}
      <h2 className="text-gradient-gold text-2xl font-semibold sm:text-4xl">{title}</h2>
      {sub && <p className="text-sm leading-7 text-muted-foreground sm:text-base">{sub}</p>}
    </div>
  );
}

function Home() {
  const order = useSectionOrder("home");
  const blocks: Record<string, () => React.ReactNode> = {
    hero: () => <Hero />,
    token: () => <TokenIntro />,
    docs: () => <Docs />,
    market: () => <Market />,
    store: () => <Store />,
    news: () => <News />,
    cta: () => <Cta />,
  };
  return (
    <main>
      {order.map((k) => (
        <div key={k}>
          {blocks[k]?.()}
          {k === "hero" && <Announcement />}
        </div>
      ))}
    </main>
  );
}

function Announcement() {
  const { t, lang } = useI18n();
  const { data: ann } = useQuery({
    queryKey: ["announcement"],
    refetchInterval: 60_000,
    queryFn: async () =>
      (await supabase.from("market").select("announcement_fa, announcement_en").eq("id", 1).single()).data,
  });
  const notice = pick(lang, ann?.announcement_fa, ann?.announcement_en);
  if (!notice) return null;
  return (
    <div className={`${wrap} pt-8`}>
      <Notice tone="gold" title={t("announcement")} className="glass">
        <div className="flex items-start gap-2">
          <Megaphone className="mt-0.5 size-4 shrink-0 text-primary" />
          <p className="whitespace-pre-line text-sm leading-7 text-foreground/90">{notice}</p>
        </div>
      </Notice>
    </div>
  );
}

function Hero() {
  const { t, lang } = useI18n();
  const highlights = useLandingItems()("hero_highlight");
  return (
    <section className="relative isolate overflow-hidden border-b border-border bg-hero">
      <div className="pointer-events-none absolute inset-0 grid-lines opacity-55" />
      <div className="bg-nile-hero pointer-events-none absolute inset-0 -z-10" />
      <div className={`${wrap} grid items-center gap-10 py-14 md:grid-cols-[1.2fr_1fr] md:py-24`}>
        <div className="animate-rise order-2 text-center md:order-1 md:text-start">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/35 bg-gold-soft px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.24em] text-primary">
            <Sparkles className="size-3.5" />
            {t("nhHeroKicker")}
          </p>
          <h1 className="text-gradient-gold mt-5 text-4xl font-semibold leading-[1.08] sm:text-5xl lg:text-6xl">
            {t("nhHeroTitle")}
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-8 text-muted-foreground sm:text-lg md:mx-0">
            {t("nhHeroSub")}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3 md:justify-start">
            <Button size="lg" variant="gold" asChild>
              <Link to="/" hash="nile-token">
                {t("nhExplore")} <ArrowRight className="size-4 rtl:rotate-180" />
              </Link>
            </Button>
            <Button size="lg" variant="glass" asChild>
              <Link to="/presale">{t("nhJoinPresale")}</Link>
            </Button>
          </div>
        </div>

        <div className="order-1 flex justify-center md:order-2">
          <div className="relative flex items-center justify-center p-4">
            <div className="pointer-events-none absolute inset-2 -z-10 rounded-full bg-electric/20 blur-3xl" />
            <div className="pointer-events-none absolute inset-8 -z-10 rounded-full bg-primary/20 blur-2xl" />
            <div className="pointer-events-none absolute inset-0 rounded-full border border-primary/20" />
            <div className="pointer-events-none absolute inset-4 rounded-full border border-electric/15" />
            <TokenArt eager className="animate-float w-60 drop-shadow-2xl sm:w-76 md:w-[24rem]" />
          </div>
        </div>
      </div>

      {highlights.length > 0 && (
        <div className="border-t border-border bg-surface/65 backdrop-blur-md">
          <ul className={`${wrap} grid grid-cols-2 gap-4 py-5 md:grid-cols-4`}>
            {highlights.map((h) => {
              const Icon = iconFor(h.icon);
              return (
                <li
                  key={h.id}
                  className="flex min-w-0 items-center gap-3 rounded-xl border border-border/70 bg-background/40 p-3.5 transition hover:border-primary/35"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-primary/25 bg-gold-soft text-primary">
                    <Icon className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold leading-5 text-foreground">
                      {pick(lang, h.title_fa, h.title_en)}
                    </p>
                    <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                      {pick(lang, h.body_fa, h.body_en)}
                    </p>
                  </div>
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
  const { data: tokens = [] } = useQuery(publicTokensQuery);
  return (
    <section className={`${sectionCls} border-b border-border`}>
      <div className={wrap}>
        <SectionHead
          id="nile-token"
          kicker={t("tdKicker")}
          title={t("primaryTokens")}
          sub={t("primaryTokensSub")}
        />
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {tokens.map((token) => (
            <article
              key={token.id}
              className="card-panel flex min-w-0 flex-col justify-between p-6 transition hover:border-primary/40 md:p-7"
            >
              <div>
                <div className="flex items-center gap-4">
                  <div className="relative shrink-0">
                    <div className="pointer-events-none absolute inset-1 -z-10 rounded-full bg-primary/20 blur-xl" />
                    <TokenImage token={token} featured={token.symbol === "NILE"} className="size-22 sm:size-24" />
                  </div>
                  <div className="min-w-0">
                    <TokenStatusBadge status={token.status} />
                    <h3 className="mt-2 text-2xl font-semibold text-foreground">{token.name}</h3>
                    <p className="font-mono text-sm font-semibold tracking-wider text-primary">{token.symbol}</p>
                  </div>
                </div>
                {(token.description_en || token.description_fa) && (
                  <p className="my-5 whitespace-pre-line text-sm leading-7 text-muted-foreground">
                    {pick(lang, token.description_fa, token.description_en)}
                  </p>
                )}
                <div className="mt-4">
                  <TokenFactsCard token={token} />
                </div>
              </div>
              <div className="mt-6">
                <Button variant="gold" asChild>
                  <Link to="/tokens/$symbol" params={{ symbol: tokenSlug(token.symbol) }}>
                    {t("lcOpenPage")} <ArrowRight className="size-4 rtl:rotate-180" />
                  </Link>
                </Button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Docs() {
  const { t } = useI18n();
  const { data: docs = [] } = useQuery(documentsQuery);
  return (
    <section className={`${sectionCls} border-b border-border`}>
      <div className={wrap}>
        <SectionHead kicker={t("navWhitepaper")} title={t("companyDocs")} sub={t("documentAvailable")} />
        <div className="mt-8">
          <DocumentList docs={docs.filter((d) => !d.token_id)} />
        </div>
        <Button className="mt-6" variant="glass" asChild>
          <Link to="/whitepaper">
            {t("docTitle")} <ArrowRight className="size-4 rtl:rotate-180" />
          </Link>
        </Button>
      </div>
    </section>
  );
}

function Market() {
  const { t, lang } = useI18n();
  const { data: rate = 0 } = useQuery({
    queryKey: ["usd-rate"],
    queryFn: async () =>
      Number((await supabase.from("market").select("usd_rate").eq("id", 1).single()).data?.usd_rate ?? 0),
  });
  const { data: coins = [] } = useQuery({
    queryKey: ["crypto-home-board"],
    refetchInterval: 60_000,
    queryFn: async () =>
      (
        await supabase
          .from("crypto_assets")
          .select("symbol,name,price_usd,open24h")
          .eq("enabled", true)
          .not("price_usd", "is", null)
          .order("sort")
          .limit(10)
      ).data ?? [],
  });
  return (
    <section className={`${sectionCls} border-b border-border`}>
      <div className={wrap}>
        <SectionHead kicker={t("navCrypto")} title={t("nhMarketTitle")} sub={t("nhMarketSub")} />
        <div className="glass-panel mt-8 overflow-x-auto">
          <table className="w-full min-w-[540px] text-sm">
            <thead className="border-b border-border bg-surface/80 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="p-4 text-start font-semibold">{t("nhAsset")}</th>
                <th className="p-4 text-end font-semibold">{t("nhPrice")}</th>
                <th className="p-4 text-end font-semibold">{t("nh24h")}</th>
                <th className="p-4 text-end font-semibold">{t("nhToman")}</th>
              </tr>
            </thead>
            <tbody>
              {coins.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-6 text-center text-muted-foreground">
                    {t("nhMarketEmpty")}
                  </td>
                </tr>
              )}
              {coins.map((c) => {
                const p = Number(c.price_usd);
                const ch = c.open24h ? ((p - Number(c.open24h)) / Number(c.open24h)) * 100 : 0;
                return (
                  <tr key={c.symbol} className="border-b border-border/60 transition-colors last:border-0 hover:bg-surface/60">
                    <td className="p-4">
                      <Link to="/crypto" className="inline-flex items-center gap-2.5 font-semibold hover:text-primary">
                        <span className="rounded-md border border-primary/25 bg-gold-soft px-2 py-0.5 font-mono text-xs font-semibold text-primary">
                          {c.symbol}
                        </span>
                        <span className="text-foreground">{c.name}</span>
                      </Link>
                    </td>
                    <td className="tabular p-4 text-end font-semibold text-foreground" dir="ltr">
                      ${p.toLocaleString("en-US", { maximumFractionDigits: p < 1 ? 6 : 2 })}
                    </td>
                    <td className="tabular p-4 text-end">
                      <span
                        dir="ltr"
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          ch >= 0 ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"
                        }`}
                      >
                        {ch >= 0 ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
                        {ch >= 0 ? "+" : ""}
                        {ch.toFixed(2)}%
                      </span>
                    </td>
                    <td className="tabular p-4 text-end font-medium text-muted-foreground">
                      {rate > 0 ? formatMoney(Math.round(p * (rate + 20000)), lang) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant="gold" asChild>
            <Link to="/crypto">
              {t("nhAllCoins")} <ArrowRight className="size-4 rtl:rotate-180" />
            </Link>
          </Button>
          <Button variant="glass" asChild>
            <Link to="/rates">{t("nhRates")}</Link>
          </Button>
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
        <SectionHead kicker={t("navShop")} title={t("nhStoreTitle")} sub={t("nhStoreSub")} />
        <div className="mt-6 flex flex-wrap gap-2">
          {cats
            .filter((c) => products.some((p) => p.category_id === c.id))
            .slice(0, 10)
            .map((c) => (
              <Link
                key={c.id}
                to="/shop"
                search={{ cat: c.id }}
                className="flex items-center gap-2 rounded-full border border-border bg-surface/80 py-1.5 pe-3.5 ps-1.5 text-sm font-medium text-foreground transition hover:border-primary/50 hover:bg-card"
              >
                {c.image_url ? (
                  <img src={c.image_url} alt="" className="size-7 rounded-full object-cover" loading="lazy" />
                ) : (
                  <span className="grid size-7 place-items-center rounded-full bg-gold-soft text-primary">
                    <ShoppingBag className="size-3.5" />
                  </span>
                )}
                {pick(lang, c.name_fa, c.name_en)}
              </Link>
            ))}
        </div>

        <div className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {featured.map((p) => (
            <div
              key={p.sku}
              className="card-panel group flex flex-col justify-between overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:border-primary/45"
            >
              <Link to="/products/$sku" params={{ sku: p.sku }} className="block">
                <div className="overflow-hidden border-b border-border/60 bg-surface">
                  <img
                    src={p.image_url!}
                    alt={pick(lang, p.name_fa, p.name_en)}
                    className="aspect-square w-full object-cover transition duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                </div>
                <div className="p-4">
                  <h3 className="line-clamp-2 font-sans text-sm font-semibold text-foreground">
                    {pick(lang, p.name_fa, p.name_en)}
                  </h3>
                  <CommercePrice usd={usd[p.sku]} toman={Number(p.buy_price)} />
                </div>
              </Link>
              <div className="px-4 pb-4">
                <Consultation />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-7 flex flex-wrap gap-3">
          <Button size="lg" variant="gold" asChild>
            <Link to="/shop">
              {t("nhVisitStore")} <ArrowRight className="size-4 rtl:rotate-180" />
            </Link>
          </Button>
          <Button size="lg" variant="glass" asChild>
            <a href={SHOPIFY_BRANCH_URL} target="_blank" rel="noopener noreferrer">
              {t("nhShopify")} <ExternalLink className="size-4" />
            </a>
          </Button>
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
    queryKey: ["market-news", lang],
    staleTime: 30 * 60_000,
    refetchInterval: 60 * 60_000,
    queryFn: () => getMarketNews({ data: { lang } }),
  });
  const img = { crypto: cryptoImg, gold: goldImg, fx: fxImg } as const;
  const label = { crypto: "newsCrypto", gold: "newsGold", fx: "newsFx" } as const;
  const picks = (["crypto", "gold", "fx"] as const).flatMap((k) => news.filter((n) => n.topic === k).slice(0, 2));
  return (
    <section className={`${sectionCls} border-b border-border`}>
      <div className={wrap}>
        <SectionHead kicker={t("nhVideo")} title={t("nhNewsTitle")} sub={t("nhNewsSub")} />
        <h3 className="mt-8 flex items-center gap-2 font-sans text-base font-semibold text-foreground">
          <PlayCircle className="size-5 text-electric" />
          {t("nhMediaTitle")}
        </h3>
        <div className="mt-4 grid gap-5 md:grid-cols-3">
          {media.map((m) => {
            const embed = youtubeEmbed(m.href);
            return (
              <article key={m.id} className="card-panel overflow-hidden transition hover:border-primary/35">
                {embed ? (
                  <iframe
                    src={embed}
                    title={pick(lang, m.title_fa, m.title_en)}
                    className="aspect-video w-full"
                    loading="lazy"
                    allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <a
                    href={m.href || settings?.youtube_url || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative grid aspect-video place-items-center overflow-hidden bg-surface"
                  >
                    {m.image_url ? (
                      <img
                        src={m.image_url}
                        alt=""
                        className="absolute inset-0 size-full object-cover opacity-80"
                        loading="lazy"
                      />
                    ) : (
                      <TokenArt className="absolute inset-0 m-auto h-4/5 w-auto opacity-60" />
                    )}
                    <Youtube className="relative size-14 text-destructive drop-shadow-lg" />
                  </a>
                )}
                <div className="p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-electric">{t("nhVideo")}</p>
                  <h4 className="mt-1.5 font-sans text-base font-semibold text-foreground">
                    {pick(lang, m.title_fa, m.title_en)}
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {pick(lang, m.body_fa, m.body_en)}
                  </p>
                </div>
              </article>
            );
          })}
          {media.length === 0 && <p className="text-sm text-muted-foreground">{t("nhMediaSoon")}</p>}
        </div>
        {settings?.youtube_url && (
          <Button className="mt-5" variant="glass" asChild>
            <a href={settings.youtube_url} target="_blank" rel="noopener noreferrer">
              <Youtube className="size-4 text-destructive" />
              {t("nhChannels")}
            </a>
          </Button>
        )}

        <h3 className="mt-12 flex items-center gap-2 font-sans text-base font-semibold text-foreground">
          <Newspaper className="size-5 text-electric" />
          {t("newsTitle")}
        </h3>
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {isLoading && <p className="text-sm text-muted-foreground">…</p>}
          {!isLoading && picks.length === 0 && <p className="text-sm text-muted-foreground">{t("newsEmpty")}</p>}
          {picks.map((n) => (
            <a
              key={n.link}
              href={n.link}
              target="_blank"
              rel="noopener noreferrer"
              className="card-panel group overflow-hidden transition hover:-translate-y-0.5 hover:border-primary/45"
            >
              <div className="relative h-36 overflow-hidden border-b border-border/60">
                <img
                  src={img[n.topic]}
                  alt=""
                  className="size-full object-cover transition duration-300 group-hover:scale-105"
                  loading="lazy"
                />
                <span className="absolute start-3 top-3 rounded-full border border-primary/35 bg-background/85 px-2.5 py-0.5 text-xs font-semibold text-primary backdrop-blur">
                  {t(label[n.topic])}
                </span>
              </div>
              <div className="p-5">
                <h4 className="line-clamp-3 font-sans text-sm font-semibold leading-6 text-foreground">
                  {n.title}
                </h4>
                <p className="mt-2.5 text-xs text-muted-foreground">
                  {n.source}
                  {n.date && ` · ${new Date(n.date).toLocaleDateString(lang === "fa" ? "fa-IR" : "en-US")}`}
                </p>
              </div>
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
        <div className="glass-panel relative overflow-hidden p-8 text-center shadow-gold md:p-16">
          <div className="bg-hero pointer-events-none absolute inset-0 -z-10" />
          <div className="pointer-events-none absolute inset-0 -z-10 grid-lines opacity-50" />
          <h2 className="text-gradient-gold text-3xl font-semibold md:text-5xl">{t("nhCtaTitle")}</h2>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-8 text-muted-foreground">{t("nhCtaSub")}</p>
          <Button size="lg" variant="gold" className="mt-8" asChild>
            {user ? (
              <Link to="/account">
                {t("nhCtaSigned")} <ArrowRight className="size-4 rtl:rotate-180" />
              </Link>
            ) : (
              <Link to="/auth">
                {t("nhCtaBtn")} <ArrowRight className="size-4 rtl:rotate-180" />
              </Link>
            )}
          </Button>
        </div>
      </div>
    </section>
  );
}
