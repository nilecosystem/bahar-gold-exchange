import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { documentsQuery, publicTokensQuery, tokenSlug } from "@/lib/tokens";
import { DocumentList } from "@/components/TokenCards";
import { PageHero, Section } from "@/components/LuxuryBlocks";

export const Route = createFileRoute("/whitepaper")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Whitepaper & Documents | NILE Ecosystem" },
      { name: "description", content: "Official NILE platform and token whitepapers, tokenomics, audits and legal documents — listed only once published by the NILE team." },
      { property: "og:title", content: "NILE Whitepaper & Documents" },
      { property: "og:description", content: "Official platform and token documents, listed once published." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WhitepaperPage,
});

function WhitepaperPage() {
  const { t } = useI18n();
  const { data: docs = [] } = useQuery(documentsQuery);
  const { data: tokens = [] } = useQuery(publicTokensQuery);
  return (
    <main>
      <PageHero eyebrow={t("tdKicker")} title={t("docPageTitle")} description={t("docPageSub")} />
      <Section title={t("docPlatform")}>
        <DocumentList docs={docs.filter((d) => !d.token_id)} />
      </Section>
      {tokens.map((tk) => (
        <Section key={tk.id} className="border-t border-border">
          <h2 className="text-gradient-gold mb-6 text-2xl font-semibold sm:text-3xl">
            <Link to="/tokens/$symbol" params={{ symbol: tokenSlug(tk.symbol) }} className="hover:underline">{tk.name}</Link>{" "}
            <span className="font-mono text-base text-muted-foreground" dir="ltr">{tk.symbol}</span>
          </h2>
          <DocumentList docs={docs.filter((d) => d.token_id === tk.id)} />
        </Section>
      ))}
    </main>
  );
}
