import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { pick } from "@/lib/landing";
import { tokenQuery, tokenSlug } from "@/lib/tokens";
import { TokenImage } from "@/components/TokenCards";
import { CampaignCards } from "@/components/presale/CampaignCards";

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
    return <main className="mx-auto max-w-3xl px-4 py-16 text-center">{isFetched && <><h1 className="text-2xl font-bold">{t("tdNotFound")}</h1><Button className="mt-6" variant="gold" asChild><Link to="/tokens">{t("tdTitle")}</Link></Button></>}</main>;
  }
  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-10">
      <div className="flex flex-wrap items-center gap-4">
        <TokenImage token={token} featured={false} className="size-20" />
        <div className="min-w-0 flex-1">
          <Link to="/tokens/$symbol" params={{ symbol: tokenSlug(token.symbol) }} className="inline-flex items-center gap-1 text-sm text-primary"><ArrowRight className="size-4 ltr:rotate-180" />{token.name}</Link>
          <h1 className="text-gold-gradient text-3xl font-black md:text-4xl">{token.symbol} · {t("slPublicCampaigns")}</h1>
          {(token.description_en || token.description_fa) && <p className="mt-1 line-clamp-2 text-muted-foreground">{pick(lang, token.description_fa, token.description_en)}</p>}
        </div>
      </div>
      <CampaignCards symbol={token.symbol} />
    </main>
  );
}
