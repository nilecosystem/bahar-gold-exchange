import { MenuLink, useMenu } from "@/lib/menu";
import { useI18n } from "@/lib/i18n";
import emblem from "@/assets/nile-logo.jpg.asset.json";
import { useQuery } from "@tanstack/react-query";
import { landingSettingsQuery } from "@/lib/landing";
import { Link } from "@tanstack/react-router";
import { ecosystemPages, SHOPIFY_BRANCH_URL } from "@/lib/ecosystem";

export function SiteFooter() {
  const { t } = useI18n();
  const { data: settings } = useQuery(landingSettingsQuery);
  const logo = settings?.site_logo_url || emblem.url;
  const menu = useMenu("footer");
  return (
    <footer className="mt-12 border-t border-primary/25 bg-card/80">
      <div className="mx-auto max-w-6xl px-4 text-sm">
        <div className="grid gap-6 py-8 md:grid-cols-3">
        <div className="space-y-3 min-w-0">
          <div className="flex items-center gap-2 font-bold text-primary"><img src={logo} alt="" width={28} height={28} loading="lazy" className="size-7 rounded-md" />{t("brand")}</div>
          <p className="text-muted-foreground">{t("footerAbout")}</p>
          <nav className="flex flex-col gap-2">{(["about", "documents", "roadmap", "guides"] as const).map((page) => <Link key={page} to="/ecosystem/$page" params={{ page }} className="text-muted-foreground hover:text-primary">{t(ecosystemPages[page].title)}</Link>)}</nav>
          {menu.filter((m) => m.footer_group === "documents").map((m) => <MenuLink key={m.id} item={m} className="block break-words text-primary underline underline-offset-4" />)}
        </div>
        <nav className="flex flex-col gap-3 min-w-0">
          <Link to="/ecosystem/$page" params={{ page: "products" }} className="font-semibold text-primary">{t("ecoProducts")}</Link>
          <p className="text-muted-foreground">{t("ecoProductsBody")}</p>
          <a href={SHOPIFY_BRANCH_URL} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4">{t("ecoBranch")} ↗</a>
          {menu.filter((m) => !["legal", "risk", "channels", "documents"].includes(m.footer_group)).map((m) => <MenuLink key={m.id} item={m} className="break-words text-muted-foreground hover:text-foreground" />)}
        </nav>
        <div className="space-y-3 min-w-0 text-muted-foreground">
          <Link to="/ecosystem/$page" params={{ page: "contact" }} className="font-semibold text-primary">{t("ecoChannels")}</Link>
          <p>{t("footerContact")}</p>
          {menu.filter((m) => m.footer_group === "channels").map((m) => <MenuLink key={m.id} item={m} className="block break-words hover:text-primary" />)}
        </div>
        </div>
        <div className="border-t border-border py-5">
          <Link to="/ecosystem/$page" params={{ page: "risk" }} className="font-semibold text-primary">{t("ecoRisk")}</Link>
          <p className="mt-2 whitespace-pre-line text-xs leading-6 text-muted-foreground">{t("ecoRiskBody")}</p>
          {menu.filter((m) => m.footer_group === "risk").map((m) => <MenuLink key={m.id} item={m} className="me-4 text-muted-foreground hover:text-primary" />)}
        </div>
        <div className="flex flex-wrap justify-between gap-4 border-t border-border py-5 text-xs text-muted-foreground">
          <nav className="flex flex-wrap gap-3">{(["privacy", "terms", "aml"] as const).map((page) => <Link key={page} to="/ecosystem/$page" params={{ page }} className="hover:text-primary">{t(ecosystemPages[page].title)}</Link>)}{menu.filter((m) => m.footer_group === "legal").map((m) => <MenuLink key={m.id} item={m} className="hover:text-primary" />)}</nav>
          <p>{t("footerCopyright")}</p>
        </div>
      </div>
    </footer>
  );
}
