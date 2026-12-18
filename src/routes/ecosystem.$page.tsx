import { DocumentList } from "@/components/TokenCards";
import { documentsQuery } from "@/lib/tokens";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { FileText, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { defaultTexts, useI18n } from "@/lib/i18n";
import { ecosystemPages, isEcosystemPage, isRedeemGuide, redeemGuidePages, SHOPIFY_BRANCH_URL } from "@/lib/ecosystem";
import { MenuLink, useMenu } from "@/lib/menu";
import { storePageHead } from "@/lib/page-head";

export const Route = createFileRoute("/ecosystem/$page")({
  staticData: { sitemap: true },
  loader: ({ params }) => {
    if (!isEcosystemPage(params.page)) throw notFound();
    return { page: params.page };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return storePageHead("Unavailable", "This ecosystem page is unavailable.");
    const definition = ecosystemPages[loaderData.page];
    const body = defaultTexts[definition.body].en.replace(/\s+/g, " ").trim();
    return storePageHead(defaultTexts[definition.title].en, body.length > 158 ? `${body.slice(0, 155).trimEnd()}…` : body);
  },
  component: EcosystemContent,
});

function EcosystemContent() {
  const { page } = Route.useLoaderData();
  const { t } = useI18n();
  const menu = useMenu("footer");
  const { data: docs = [] } = useQuery(documentsQuery);
  const definition = ecosystemPages[page];
  const links = menu.filter((item) => item.footer_group === definition.group);
  return (
    <main className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-3xl font-bold text-primary">{t(definition.title)}</h1>
      <p className="mt-6 whitespace-pre-line leading-8 text-muted-foreground">{t(page === "documents" && links.some((item) => /^https:\/\//.test(item.href)) ? "documentAvailable" : definition.body)}</p>
      {page === "documents" && <div className="mt-8"><DocumentList docs={docs.filter((d) => !d.token_id)} /></div>}
      <div className="mt-8 flex flex-col items-start gap-4">
        {links.map((item) => <div key={item.id} className="flex items-center gap-2"><FileText className="size-4 text-primary" /><MenuLink item={item} className="break-words text-primary underline underline-offset-4" /></div>)}
        {page === "products" && <><Button asChild><a href={SHOPIFY_BRANCH_URL} target="_blank" rel="noopener noreferrer"><ExternalLink className="size-4" />{t("ecoBranch")}</a></Button><Button variant="outline" asChild><Link to="/shop">{t("navShop")}</Link></Button></>}
        {page === "roadmap" && <Button asChild><Link to="/roadmap">{t("rmTitle")}</Link></Button>}
        {page === "documents" && <><Button asChild><Link to="/whitepaper">{t("docPageTitle")}</Link></Button><Button variant="outline" asChild><Link to="/tokens">{t("tdTitle")}</Link></Button></>}
        {page === "contact" && <Button asChild><Link to="/support">{t("navSupport")}</Link></Button>}
      </div>
      {(page === "guides" || isRedeemGuide(page)) && (
        <section className="mt-10 border-t border-border pt-6">
          <h2 className="text-xl font-bold">{t("redeemGuidesTitle")}</h2>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {redeemGuidePages.filter((k) => k !== page).map((k) => (
              <li key={k}><Link to="/ecosystem/$page" params={{ page: k }} className="text-primary underline underline-offset-4">{t(ecosystemPages[k].title)}</Link></li>
            ))}
          </ul>
          <Button className="mt-6" variant="outline" asChild><Link to="/shop">{t("navShop")}</Link></Button>
        </section>
      )}
    </main>
  );
}