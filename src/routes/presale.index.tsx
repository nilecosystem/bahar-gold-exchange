import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, Gem, Rocket, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useI18n } from "@/lib/i18n";
import { useUser } from "@/lib/auth";
import { TokenArt, TokenFacts, useFeaturedToken } from "@/components/NileToken";
import { RoadmapTimeline, WaitlistPanel } from "@/components/TokenCards";
import { roadmapQuery } from "@/lib/tokens";
import { landingSettingsQuery, pick, useLandingItems, useSectionOrder } from "@/lib/landing";
import { CampaignCards } from "@/components/presale/CampaignCards";

export const Route = createFileRoute("/presale/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "NILE Token Presale — Coming Soon | NILE Ecosystem" },
      { name: "description", content: "NILE Token information, presale status, roadmap, FAQ and community reward programs. The presale is not open yet and no payments are accepted." },
      { property: "og:title", content: "NILE Token Presale — Coming Soon" },
      { property: "og:description", content: "Token information, roadmap and community programs for the upcoming NILE Token presale." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Presale,
});

const wrap = "mx-auto max-w-7xl px-4 sm:px-6";
const sec = "py-12 md:py-16 border-b border-border";
const H = ({ children, id }: { children: React.ReactNode; id?: string }) => (
  <h2 id={id} className="text-gradient-gold scroll-mt-24 text-2xl font-semibold md:text-3xl">{children}</h2>
);

function Presale() {
  const order = useSectionOrder("presale");
  const blocks: Record<string, () => React.ReactNode> = {
    hero: () => <Hero />, campaigns: () => <Campaigns />, token: () => <TokenBlock />, info: () => <Info />, waitlist: () => <Waitlist />, distribution: () => <Distribution />, roadmap: () => <Roadmap />,
    faq: () => <Faq />, referral: () => <Program kind="referral" />, promo: () => <Program kind="promo" />, levels: () => <Levels />, terms: () => <Terms />,
  };
  return <main>{order.map((k) => <div key={k}>{blocks[k]?.()}</div>)}</main>;
}

function StatusBadge() {
  const { t } = useI18n();
  const { data } = useQuery(landingSettingsQuery);
  const open = !!data?.presale_open;
  return (
    <p className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold uppercase tracking-wider ${open ? "border-success/40 bg-success/15 text-success" : "border-primary/40 bg-gold-soft text-primary"}`}>
      {open ? <CheckCircle2 className="size-4" /> : <Clock className="size-4" />}
      {open ? t("psOpenBadge") : t("psBadge")}
    </p>
  );
}

function Hero() {
  const { t } = useI18n();
  const { user } = useUser();
  return (
    <section className="relative isolate overflow-hidden border-b border-border bg-hero">
      <div className="pointer-events-none absolute inset-0 grid-lines opacity-55" />
      <div className="bg-nile-hero pointer-events-none absolute inset-0 -z-10" />
      <div className={`${wrap} grid items-center gap-10 py-14 md:grid-cols-[1.2fr_1fr] md:py-20`}>
        <div className="animate-rise order-2 text-center md:order-1 md:text-start">
          <StatusBadge />
          <h1 className="text-gradient-gold mt-4 text-4xl font-semibold leading-[1.1] md:text-6xl">{t("psTitle")}</h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">{t("psSub")}</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3 md:justify-start">
            <Button size="lg" variant="gold" asChild>
              {user ? <Link to="/account">{t("nhCtaSigned")}</Link> : <Link to="/auth">{t("nhCtaBtn")}</Link>}
            </Button>
            <Button size="lg" variant="glass" asChild>
              <Link to="/presale" hash="token-info">{t("psTokenInfo")}</Link>
            </Button>
          </div>
        </div>
        <div className="order-1 flex justify-center md:order-2">
          <div className="relative p-4">
            <div className="pointer-events-none absolute inset-4 -z-10 rounded-full bg-electric/20 blur-3xl" />
            <TokenArt eager className="animate-float w-60 drop-shadow-2xl md:w-96" />
          </div>
        </div>
      </div>
    </section>
  );
}

function Campaigns() {
  const { t } = useI18n();
  return <section className={sec}><div className={wrap}><H id="campaigns">{t("slPublicCampaigns")}</H><p className="mt-2 text-muted-foreground">{t("slPublicCampaignsSub")}</p><div className="mt-6"><CampaignCards /></div></div></section>;
}

function TokenBlock() {
  const { t } = useI18n();
  return <section className={sec}><div className={wrap}><H id="token-info">{t("psTokenInfo")}</H><div className="mt-6"><TokenFacts /></div></div></section>;
}

function Info() {
  const { t, lang } = useI18n();
  const phases = useLandingItems()("presale_phase");
  return (
    <section className={sec}>
      <div className={wrap}>
        <H>{t("psInfoTitle")}</H>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card-panel border-primary/40 p-6">
            <span className="inline-flex size-10 items-center justify-center rounded-lg bg-gold-soft text-primary"><Rocket className="size-5" /></span>
            <p className="mt-4 text-xs uppercase tracking-wider text-muted-foreground">{t("psStatusTitle")}</p>
            <p className="mt-1 font-semibold text-foreground">{t("psComingSoon")}</p>
          </div>
          {phases.map((p) => (
            <div key={p.id} className="card-panel p-6">
              <span className="inline-flex size-10 items-center justify-center rounded-lg bg-electric-soft text-electric"><Clock className="size-5" /></span>
              <p className="mt-4 text-xs uppercase tracking-wider text-muted-foreground">{pick(lang, p.title_fa, p.title_en)}</p>
              <p className="mt-1 font-semibold text-foreground">{pick(lang, p.value_fa, p.value_en) || t("psTba")}</p>
              {p.body_en && <p className="mt-1 text-xs text-muted-foreground">{pick(lang, p.body_fa, p.body_en)}</p>}
            </div>
          ))}
        </div>
        <p className="mt-5 flex gap-2 text-sm leading-7 text-muted-foreground"><ShieldAlert className="mt-1 size-4 shrink-0 text-primary" />{t("psInfoNote")}</p>
      </div>
    </section>
  );
}

function Distribution() {
  const { t, lang } = useI18n();
  const rows = useLandingItems()("distribution");
  return (
    <section className={sec}>
      <div className={wrap}>
        <H>{t("psDistTitle")}</H>
        {rows.length === 0 ? (
          <div className="card-panel mt-6 grid place-items-center border-dashed border-primary/40 p-10 text-center">
            <div className="grid size-28 place-items-center rounded-full border-[12px] border-surface bg-gold-soft"><Gem className="size-8 text-primary" /></div>
            <p className="mt-4 font-semibold text-foreground">{t("psDistSoon")}</p>
          </div>
        ) : (
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {rows.map((r) => (
              <li key={r.id} className="card-panel flex items-center justify-between gap-3 p-4">
                <span className="font-medium text-foreground">{pick(lang, r.title_fa, r.title_en)}</span>
                <b className="tabular font-semibold text-primary" dir="auto">{pick(lang, r.value_fa, r.value_en) || t("psTbaShort")}</b>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function Roadmap() {
  const { t } = useI18n();
  const { token } = useFeaturedToken();
  const { data: items = [] } = useQuery(roadmapQuery);
  return (
    <section className={sec}>
      <div className={wrap}>
        <H>{t("psRoadmapTitle")}</H>
        <div className="mt-6"><RoadmapTimeline items={token ? items.filter((i) => i.token_id === token.id) : []} /></div>
      </div>
    </section>
  );
}

function Waitlist() {
  const { t } = useI18n();
  const { token } = useFeaturedToken();
  if (!token) return null;
  return (
    <section className={sec}>
      <div className={wrap}>
        <H id="waitlist">{t("wlTitle")}</H>
        <p className="mt-2 text-muted-foreground">{t("wlSub")}</p>
        <div className="mt-6"><WaitlistPanel token={token} /></div>
      </div>
    </section>
  );
}

function Faq() {
  const { t, lang } = useI18n();
  const qs = useLandingItems()("faq");
  return (
    <section className={sec}>
      <div className={`${wrap} max-w-3xl`}>
        <H>{t("psFaqTitle")}</H>
        <Accordion type="single" collapsible className="card-panel mt-6 px-5">
          {qs.map((q) => (
            <AccordionItem key={q.id} value={q.id}>
              <AccordionTrigger className="text-start font-medium">{pick(lang, q.title_fa, q.title_en)}</AccordionTrigger>
              <AccordionContent className="leading-7 text-muted-foreground">{pick(lang, q.body_fa, q.body_en)}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}

function Program({ kind }: { kind: "referral" | "promo" }) {
  const { t, lang } = useI18n();
  const items = useLandingItems()(kind);
  return (
    <section className={sec}>
      <div className={wrap}>
        <H>{kind === "referral" ? t("psRefTitle") : t("psPromoTitle")}</H>
        <p className="mt-2 text-muted-foreground">{kind === "referral" ? t("psRefSub") : t("psPromoSub")}</p>
        <ul className="mt-6 grid gap-3 md:grid-cols-2">
          {items.map((i) => (
            <li key={i.id} className="card-panel flex gap-3 p-4 text-sm leading-6">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" />
              <span>{pick(lang, i.title_fa, i.title_en)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 rounded-xl border border-dashed border-primary/40 bg-gold-soft p-3.5 text-sm text-primary">{t("psProgramSoon")}</p>
      </div>
    </section>
  );
}

function Levels() {
  const { t, lang } = useI18n();
  const levels = useLandingItems()("level");
  return (
    <section className={sec}>
      <div className={wrap}>
        <H>{t("psLevelsTitle")}</H>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {levels.map((l, i) => (
            <div key={l.id} className="card-panel p-5 text-center transition hover:border-primary/45" style={{ opacity: 0.72 + i * 0.07 }}>
              <span className="mx-auto grid size-11 place-items-center rounded-xl bg-gold-soft text-primary"><Gem className="size-5" /></span>
              <p className="mt-3 font-semibold text-foreground">{pick(lang, l.title_fa, l.title_en)}</p>
              {(l.body_en || l.body_fa) && <p className="mt-1 text-xs text-muted-foreground">{pick(lang, l.body_fa, l.body_en)}</p>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Terms() {
  const { t, lang } = useI18n();
  const terms = useLandingItems()("term");
  return (
    <section className="py-12 md:py-16">
      <div className={`${wrap} max-w-3xl`}>
        <H>{t("psTermsTitle")}</H>
        <ol className="mt-5 list-decimal space-y-2.5 ps-6 text-sm leading-7 text-muted-foreground">
          {terms.map((x) => <li key={x.id}>{pick(lang, x.title_fa, x.title_en)}</li>)}
        </ol>
        <p className="mt-6 text-sm">
          <Link to="/ecosystem/$page" params={{ page: "risk" }} className="text-primary underline">{t("ecoRisk")}</Link>
        </p>
      </div>
    </section>
  );
}
