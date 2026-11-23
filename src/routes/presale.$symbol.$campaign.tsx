import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { publicCampaignQuery } from "@/lib/presale";
import { CampaignView } from "@/components/presale/CampaignView";

export const Route = createFileRoute("/presale/$symbol/$campaign")({
  staticData: { sitemap: false },
  head: ({ params }) => {
    const sym = params.symbol.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
    const name = params.campaign.replace(/[^a-z0-9-]/gi, " ").slice(0, 60);
    const title = `${sym} ${name} — Token Sale Campaign | NILE Ecosystem`;
    const desc = `${sym} token sale campaign: phases, configured price, allocation, verified progress, eligibility, KYC requirements, terms and FAQ.`;
    return { meta: [
      { title }, { name: "description", content: desc }, { property: "og:title", content: title }, { property: "og:description", content: desc },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    ] };
  },
  component: CampaignPage,
});

function CampaignPage() {
  const { symbol, campaign } = Route.useParams();
  const { t } = useI18n();
  const { data, isFetched } = useQuery(publicCampaignQuery(symbol, campaign));
  if (!data) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        {isFetched && <><h1 className="text-2xl font-bold">{t("slCampaignNotFound")}</h1><Button className="mt-6" variant="gold" asChild><Link to="/presale">{t("slPublicCampaigns")}</Link></Button></>}
      </main>
    );
  }
  return <CampaignView data={data} />;
}
