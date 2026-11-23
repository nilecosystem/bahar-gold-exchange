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

const sec = "border-b border-border py-10 md:py-12";
const H = ({ children, id }: { children: React.ReactNode; id?: string }) => <h2 id={id} className="text-gold-gradient scroll-mt-24 text-2xl font-extrabold md:text-3xl">{children}</h2>;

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
        {isFetched && <>
          <h1 className="text-2xl font-bold">{t("tdNotFound")}</h1>
          <Button className="mt-6" variant="gold" asChild><Link to="/tokens">{t("tdTitle")}</Link></Button>
        </>}
      </main>
    );
  }
  const featured = all[0]?.id === token.id;
  return (
    <main>
      <section className="relative isolate overflow-hidden border-b border-emerald/30">
        <div className="bg-nile-hero absolute inset-0 -z-10" />
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 md:grid-cols-[3fr_2fr] md:py-16">
          <div className="order-2 text-center md:order-1 md:text-start">
            <Link to="/tokens" className="inline-flex items-center gap-1 text-sm text-primary"><ArrowRight className="size-4 ltr:rotate-180" />{t("tdTitle")}</Link>
            <div className="mt-3"><TokenStatusBadge status={token.status} /></div>
            <h1 className="text-gold-gradient mt-3 text-4xl font-black md:text-6xl">{token.name}</h1>
            <p className="mt-1 font-mono text-lg text-primary" dir="ltr">{token.symbol}</p>
            {(token.description_fa || token.description_en) && <p className="mx-auto mt-4 max-w-xl whitespace-pre-line leading-8 text-muted-foreground md:mx-0">{pick(lang, token.description_fa, token.description_en)}</p>}
            <div className="mt-6 flex flex-wrap justify-center gap-3 md:justify-start">
              <Button variant="gold" asChild><a href="#waitlist">{t("wlTitle")}</a></Button>
              <Button variant="outline" asChild><a href="#documents">{t("docTitle")}</a></Button>
              {featured && <Button variant="outline" asChild><Link to="/presale">{t("nhViewPresale")}</Link></Button>}
              <Button variant="outline" asChild><Link to="/presale/$symbol" params={{ symbol: tokenSlug(token.symbol) }}>{t("slPublicCampaigns")}</Link></Button>
            </div>
          </div>
          <div className="order-1 flex justify-center md:order-2"><TokenImage token={token} featured={featured} className="animate-float w-56 drop-shadow-2xl md:w-80" /></div>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4">
        <section className={sec}><H>{t("psTokenInfo")}</H><div className="mt-6"><TokenFactsCard token={token} /></div></section>
        <section className={sec}><H id="roadmap">{t("rmTokenTitle")}</H><div className="mt-6"><RoadmapTimeline items={roadmap.filter((r) => r.token_id === token.id)} /></div></section>
        <section className={sec}><H id="documents">{t("docTitle")}</H><div className="mt-6"><DocumentList docs={docs.filter((d) => d.token_id === token.id)} /></div></section>
        <section className={sec}><H id="waitlist">{t("wlTitle")}</H><div className="mt-6"><WaitlistPanel token={token} /></div></section>
        <p className="flex gap-2 py-8 text-sm leading-7 text-muted-foreground"><ShieldAlert className="mt-1 size-4 shrink-0 text-primary" />{t("tdRisk")} <Link to="/ecosystem/$page" params={{ page: "risk" }} className="text-primary underline">{t("ecoRisk")}</Link></p>
      </div>
    </main>
  );
}
