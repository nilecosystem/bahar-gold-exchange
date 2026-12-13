import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink, ShieldAlert } from "lucide-react";
import { MenuLink, useMenu } from "@/lib/menu";
import { useI18n } from "@/lib/i18n";
import { landingSettingsQuery } from "@/lib/landing";
import { ecosystemPages, SHOPIFY_BRANCH_URL } from "@/lib/ecosystem";
import { BrandLogo } from "@/components/SiteHeader";

export function SiteFooter() {
  const { t } = useI18n();
  const { data: settings } = useQuery(landingSettingsQuery);
  const logo = settings?.site_logo_url;
  const menu = useMenu("footer");

  const linkCls = "text-sm text-muted-foreground transition-colors hover:text-primary";

  return (
    <footer className="mt-16 border-t border-border bg-surface/70 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          {/* Brand */}
          <div className="min-w-0 space-y-4">
            <BrandLogo logoUrl={logo} />
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">{t("footerAbout")}</p>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/tokens"
                className="rounded-full border border-primary/30 bg-gold-soft px-3 py-1 text-xs font-semibold text-primary transition hover:brightness-110"
              >
                {t("navTokens")}
              </Link>
              <Link
                to="/presale"
                className="rounded-full border border-electric/30 bg-electric-soft px-3 py-1 text-xs font-semibold text-electric transition hover:brightness-110"
              >
                {t("navPresale")}
              </Link>
            </div>
          </div>

          {/* Ecosystem */}
          <div className="min-w-0 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">
              {t("footerEcosystem")}
            </p>
            <nav className="flex flex-col gap-2.5">
              <Link to="/tokens" className={linkCls}>{t("navTokens")}</Link>
              <Link to="/presale" className={linkCls}>{t("navPresale")}</Link>
              <Link to="/roadmap" className={linkCls}>{t("navRoadmap")}</Link>
              <Link to="/whitepaper" className={linkCls}>{t("navWhitepaper")}</Link>
              {(["about", "documents", "guides"] as const).map((page) => (
                <Link key={page} to="/ecosystem/$page" params={{ page }} className={linkCls}>
                  {t(ecosystemPages[page].title)}
                </Link>
              ))}
              {menu
                .filter((m) => m.footer_group === "documents")
                .map((m) => (
                  <MenuLink
                    key={m.id}
                    item={m}
                    className="break-words text-sm text-primary underline underline-offset-4"
                  />
                ))}
            </nav>
          </div>

          {/* Products & Branch */}
          <div className="min-w-0 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">
              {t("navProducts")}
            </p>
            <nav className="flex flex-col gap-2.5">
              <Link to="/shop" className={linkCls}>{t("navShop")}</Link>
              <Link to="/crypto" className={linkCls}>{t("navCrypto")}</Link>
              <Link to="/invest" className={linkCls}>{t("navInvest")}</Link>
              <Link to="/rates" className={linkCls}>{t("navRates")}</Link>
              <Link to="/assistant" className={linkCls}>{t("navAssistant")}</Link>
              <a
                href={SHOPIFY_BRANCH_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm text-primary transition hover:underline"
              >
                {t("ecoBranch")} <ExternalLink className="size-3.5" />
              </a>
              {menu
                .filter((m) => !["legal", "risk", "channels", "documents"].includes(m.footer_group))
                .map((m) => (
                  <MenuLink key={m.id} item={m} className={`break-words ${linkCls}`} />
                ))}
            </nav>
          </div>

          {/* Channels & Contact */}
          <div className="min-w-0 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">
              {t("ecoChannels")}
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">{t("footerContact")}</p>
            <nav className="flex flex-col gap-2.5">
              <Link to="/ecosystem/$page" params={{ page: "contact" }} className={linkCls}>
                {t("ecoChannels")}
              </Link>
              <Link to="/support" className={linkCls}>{t("navSupport")}</Link>
              {menu
                .filter((m) => m.footer_group === "channels")
                .map((m) => (
                  <MenuLink key={m.id} item={m} className={`break-words ${linkCls}`} />
                ))}
            </nav>
          </div>
        </div>

        {/* Risk Disclosure */}
        <div className="border-t border-border py-6">
          <div className="flex flex-col gap-2 rounded-xl border border-border/80 bg-background/50 p-4 sm:flex-row sm:items-start sm:gap-3">
            <ShieldAlert className="mt-0.5 size-4 shrink-0 text-primary" />
            <div className="space-y-1">
              <Link
                to="/ecosystem/$page"
                params={{ page: "risk" }}
                className="text-xs font-semibold uppercase tracking-wider text-primary hover:underline"
              >
                {t("ecoRisk")}
              </Link>
              <p className="whitespace-pre-line text-xs leading-6 text-muted-foreground">{t("ecoRiskBody")}</p>
              <div className="flex flex-wrap gap-3">
                {menu
                  .filter((m) => m.footer_group === "risk")
                  .map((m) => (
                    <MenuLink key={m.id} item={m} className="text-xs text-muted-foreground hover:text-primary" />
                  ))}
              </div>
            </div>
          </div>
        </div>

        {/* Legal & Copyright */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border py-6 text-xs text-muted-foreground">
          <nav className="flex flex-wrap gap-4">
            {(["privacy", "terms", "aml"] as const).map((page) => (
              <Link key={page} to="/ecosystem/$page" params={{ page }} className="hover:text-primary">
                {t(ecosystemPages[page].title)}
              </Link>
            ))}
            <Link to="/rules" className="hover:text-primary">{t("navRules")}</Link>
            {menu
              .filter((m) => m.footer_group === "legal")
              .map((m) => (
                <MenuLink key={m.id} item={m} className="hover:text-primary" />
              ))}
          </nav>
          <p>{t("footerCopyright")}</p>
        </div>
      </div>
    </footer>
  );
}
