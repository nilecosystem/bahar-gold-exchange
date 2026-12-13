import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { pick } from "@/lib/landing";
import { documentsQuery, publicTokensQuery, roadmapQuery, tokenQuery, tokenSlug } from "@/lib/tokens";
import { DocumentList, RoadmapTimeline, TokenFactsCard, TokenImage, TokenStatusBadge, WaitlistPanel } from "@/components/TokenCards";

export const Route = createFileRoute("/tokens/$symbol")({
  staticData: { sitemap: true },
  head: ({ params }) => {
    const sym = params.symbol.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
    const title = `${sym} Token — Facts, Roadmap & Documents | NILE Ecosystem`;
    const desc = `${sym} token facts, network, supply, contract status, roadmap, whitepaper and waitlist in the NILE Ecosystem.`;
    return {
      meta: [
        { title }, { name: "description", content: desc },
        { property: "og:title", content: title }, { property: "og:description", content: desc },
        { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: TokenPage,
});

const sec = "border-b border-border py-12 md:py-16";
const H = ({ children, id }: { children: React.ReactNode; id?: string }) => (
  <h2 id={id} className="text-gradient-gold scroll-mt-24 text-2xl font-semibold md:text-3xl">{children}</h2>
);

function TokenPage() {
  const { symbol } = Route.useParams();
  const { t, lang } = useI18n();
  const { data: token, isFetched } = useQuery(tokenQuery(symbol));
  const { data: all = [] } = useQuery(publicTokensQuery);
  const { data: roadmap = [] } = useQuery(roadmapQuery);
  const { data: docs = [] } = useQuery(documentsQuery);

  if (!token) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        {isFetched && (
          <div className="card-panel p-8">
            <h1 className="text-2xl font-semibold">{t("tdNotFound")}</h1>
            <Button className="mt-6" variant="gold" asChild>
              <Link to="/tokens">{t("tdTitle")}</Link>
            </Button>
          </div>
        )}
      </main>
    );
  }

  const featured = all[0]?.id === token.id;
  return (
    <main>
      <section className="relative isolate overflow-hidden border-b border-border bg-hero">
        <div className="pointer-events-none absolute inset-0 grid-lines opacity-55" />
        <div className="bg-nile-hero pointer-events-none absolute inset-0 -z-10" />
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.35fr_1fr] md:py-20">
          <div className="animate-rise order-2 text-center md:order-1 md:text-start">
            <Link to="/tokens" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
              <ArrowRight className="size-4 ltr:rotate-180" />
              {t("tdTitle")}
            </Link>
            <div className="mt-3"><TokenStatusBadge status={token.status} /></div>
            <h1 className="text-gradient-gold mt-3 text-4xl font-semibold md:text-6xl">{token.name}</h1>
            <p className="mt-1.5 font-mono text-lg font-semibold tracking-wider text-primary" dir="ltr">{token.symbol}</p>
            {(token.description_fa || token.description_en) && (
              <p className="mx-auto mt-4 max-w-xl whitespace-pre-line text-base leading-8 text-muted-foreground md:mx-0">
                {pick(lang, token.description_fa, token.description_en)}
              </p>
            )}
            <div className="mt-7 flex flex-wrap justify-center gap-3 md:justify-start">
              <Button variant="gold" asChild><a href="#waitlist">{t("wlTitle")}</a></Button>
              <Button variant="glass" asChild><a href="#documents">{t("docTitle")}</a></Button>
              {featured && <Button variant="glass" asChild><Link to="/presale">{t("nhViewPresale")}</Link></Button>}
              <Button variant="glass" asChild>
                <Link to="/presale/$symbol" params={{ symbol: tokenSlug(token.symbol) }}>{t("slPublicCampaigns")}</Link>
              </Button>
            </div>
          </div>
          <div className="order-1 flex justify-center md:order-2">
            <div className="relative p-4">
              <div className="pointer-events-none absolute inset-4 -z-10 rounded-full bg-primary/20 blur-3xl" />
              <TokenImage token={token} featured={featured} className="animate-float w-56 drop-shadow-2xl md:w-80" />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <section className={sec}><H>{t("psTokenInfo")}</H><div className="mt-6"><TokenFactsCard token={token} /></div></section>
        <section className={sec}><H id="roadmap">{t("rmTokenTitle")}</H><div className="mt-6"><RoadmapTimeline items={roadmap.filter((r) => r.token_id === token.id)} /></div></section>
        <section className={sec}><H id="documents">{t("docTitle")}</H><div className="mt-6"><DocumentList docs={docs.filter((d) => d.token_id === token.id)} /></div></section>
        <section className={sec}><H id="waitlist">{t("wlTitle")}</H><div className="mt-6"><WaitlistPanel token={token} /></div></section>
        <p className="flex gap-2 py-8 text-sm leading-7 text-muted-foreground">
          <ShieldAlert className="mt-1 size-4 shrink-0 text-primary" />
          <span>
            {t("tdRisk")}{" "}
            <Link to="/ecosystem/$page" params={{ page: "risk" }} className="text-primary underline">{t("ecoRisk")}</Link>
          </span>
        </p>
      </div>
    </main>
  );
}
