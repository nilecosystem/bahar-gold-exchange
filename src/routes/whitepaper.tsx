import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { documentsQuery, publicTokensQuery, tokenSlug } from "@/lib/tokens";
import { DocumentList } from "@/components/TokenCards";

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
    <main className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="text-gold-gradient text-3xl font-extrabold md:text-5xl">{t("docPageTitle")}</h1>
      <p className="mt-3 leading-7 text-muted-foreground">{t("docPageSub")}</p>
      <section className="mt-10">
        <h2 className="text-2xl font-bold text-primary">{t("docPlatform")}</h2>
        <div className="mt-5"><DocumentList docs={docs.filter((d) => !d.token_id)} /></div>
      </section>
      {tokens.map((tk) => (
        <section key={tk.id} className="mt-12">
          <h2 className="text-2xl font-bold text-primary"><Link to="/tokens/$symbol" params={{ symbol: tokenSlug(tk.symbol) }} className="hover:underline">{tk.name}</Link> <span className="font-mono text-base text-muted-foreground" dir="ltr">{tk.symbol}</span></h2>
          <div className="mt-5"><DocumentList docs={docs.filter((d) => d.token_id === tk.id)} /></div>
        </section>
      ))}
    </main>
  );
}
