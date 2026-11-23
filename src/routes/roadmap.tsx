import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { publicTokensQuery, roadmapQuery, tokenSlug } from "@/lib/tokens";
import { RoadmapTimeline } from "@/components/TokenCards";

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
    <main className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-gold-gradient text-3xl font-extrabold md:text-5xl">{t("rmTitle")}</h1>
      <p className="mt-3 leading-7 text-muted-foreground">{t("rmSub")}</p>
      <section className="mt-10">
        <h2 className="text-2xl font-bold text-primary">{t("rmPlatform")}</h2>
        <div className="mt-5"><RoadmapTimeline items={items.filter((i) => !i.token_id)} /></div>
      </section>
      {tokens.map((tk) => (
        <section key={tk.id} className="mt-12">
          <h2 className="text-2xl font-bold text-primary"><Link to="/tokens/$symbol" params={{ symbol: tokenSlug(tk.symbol) }} className="hover:underline">{tk.name}</Link> <span className="font-mono text-base text-muted-foreground" dir="ltr">{tk.symbol}</span></h2>
          <div className="mt-5"><RoadmapTimeline items={items.filter((i) => i.token_id === tk.id)} /></div>
        </section>
      ))}
    </main>
  );
}
