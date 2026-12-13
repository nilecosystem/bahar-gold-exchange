import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { publicTokensQuery, roadmapQuery, tokenSlug } from "@/lib/tokens";
import { RoadmapTimeline } from "@/components/TokenCards";
import { PageHero, Section } from "@/components/LuxuryBlocks";

export const Route = createFileRoute("/roadmap")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Roadmap — NILE Platform & Tokens | NILE Ecosystem" },
      { name: "description", content: "Milestones for the NILE platform and each NILE Ecosystem token, with their current status. Dates are published only once confirmed." },
      { property: "og:title", content: "NILE Ecosystem Roadmap" },
      { property: "og:description", content: "Platform and token milestones with their current status." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RoadmapPage,
});

function RoadmapPage() {
  const { t } = useI18n();
  const { data: items = [] } = useQuery(roadmapQuery);
  const { data: tokens = [] } = useQuery(publicTokensQuery);
  return (
    <main>
      <PageHero eyebrow={t("tdKicker")} title={t("rmTitle")} description={t("rmSub")} />
      <Section title={t("rmPlatform")}>
        <RoadmapTimeline items={items.filter((i) => !i.token_id)} />
      </Section>
      {tokens.map((tk) => (
        <Section key={tk.id} className="border-t border-border">
          <h2 className="text-gradient-gold mb-6 text-2xl font-semibold sm:text-3xl">
            <Link to="/tokens/$symbol" params={{ symbol: tokenSlug(tk.symbol) }} className="hover:underline">{tk.name}</Link>{" "}
            <span className="font-mono text-base text-muted-foreground" dir="ltr">{tk.symbol}</span>
          </h2>
          <RoadmapTimeline items={items.filter((i) => i.token_id === tk.id)} />
        </Section>
      ))}
    </main>
  );
}
