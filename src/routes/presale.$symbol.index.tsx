import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { pick } from "@/lib/landing";
import { tokenQuery, tokenSlug } from "@/lib/tokens";
import { TokenImage } from "@/components/TokenCards";
import { CampaignCards } from "@/components/presale/CampaignCards";
import { Section } from "@/components/LuxuryBlocks";

export const Route = createFileRoute("/presale/$symbol/")({
  staticData: { sitemap: false },
  head: ({ params }) => {
    const sym = params.symbol.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
    const title = `${sym} Token Sale Campaigns | NILE Ecosystem`;
    const desc = `Published ${sym} token sale campaigns, phases, configured prices and eligibility in the NILE Ecosystem.`;
    return { meta: [
      { title }, { name: "description", content: desc }, { property: "og:title", content: title }, { property: "og:description", content: desc },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    ] };
  },
  component: TokenPresale,
});

function TokenPresale() {
  const { symbol } = Route.useParams();
  const { t, lang } = useI18n();
  const { data: token, isFetched } = useQuery(tokenQuery(symbol));
  if (!token) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        {isFetched && (
          <div className="card-panel p-8">
            <h1 className="text-2xl font-semibold">{t("tdNotFound")}</h1>
            <Button className="mt-6" variant="gold" asChild><Link to="/tokens">{t("tdTitle")}</Link></Button>
          </div>
        )}
      </main>
    );
  }
  return (
    <main>
      <section className="relative overflow-hidden border-b border-border bg-hero">
        <div className="pointer-events-none absolute inset-0 grid-lines opacity-50" />
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-6 px-4 py-10 sm:px-6 md:py-14">
          <TokenImage token={token} featured={false} className="size-20 shrink-0" />
          <div className="min-w-0 flex-1">
            <Link to="/tokens/$symbol" params={{ symbol: tokenSlug(token.symbol) }} className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
              <ArrowRight className="size-4 ltr:rotate-180" />{token.name}
            </Link>
            <h1 className="text-gradient-gold mt-1 text-3xl font-semibold md:text-5xl">
              {token.symbol} · {t("slPublicCampaigns")}
            </h1>
            {(token.description_en || token.description_fa) && (
              <p className="mt-2 line-clamp-2 max-w-2xl text-muted-foreground">{pick(lang, token.description_fa, token.description_en)}</p>
            )}
          </div>
        </div>
      </section>
      <Section>
        <CampaignCards symbol={token.symbol} />
      </Section>
    </main>
  );
}
