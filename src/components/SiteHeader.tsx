import { Link, useNavigate } from "@tanstack/react-router";
import { Languages } from "lucide-react";
import emblem from "@/assets/nile-logo.jpg.asset.json";
import { useQuery } from "@tanstack/react-query";
import { landingSettingsQuery } from "@/lib/landing";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { MenuLink, useMenu } from "@/lib/menu";
import { useIsAdmin, useUser } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

export function SiteHeader() {
  const { t, lang, setLang } = useI18n();
  const { data: settings } = useQuery(landingSettingsQuery);
  const logo = settings?.site_logo_url || emblem.url;
  const { user } = useUser();
  const isAdmin = useIsAdmin(user?.id);
  const navigate = useNavigate();
  const menu = useMenu("header");
  const linkCls = "rounded-md px-2 py-1 text-sm text-muted-foreground hover:text-foreground";
  const active = { className: "rounded-md px-2 py-1 text-sm text-primary font-semibold" };

  return (
    <header className="site-header sticky top-0 z-40 border-b border-primary/25 bg-background/80 shadow-gold backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
        <Link to="/" className="flex shrink-0 items-center gap-2 font-bold text-primary">
          <img src={logo} alt="" width={32} height={32} className="size-8 rounded-lg" />
          <span>{t("brand")}</span>
        </Link>
        <nav className="order-3 hidden w-full flex-wrap items-center gap-1 md:flex">
          {menu.map((m) => <MenuLink key={m.id} item={m} className={linkCls} activeClassName={active.className} />)}
          {user && (
            <>
              <Link to="/orders" className={linkCls} activeProps={active}>{t("navOrders")}</Link>
              <Link to="/account" className={linkCls} activeProps={active}>{t("navAccount")}</Link>
              <Link to="/support" className={linkCls} activeProps={active}>{t("navSupport")}</Link>
              {isAdmin && <Link to="/admin" className={linkCls} activeProps={active}>{t("navAdmin")}</Link>}
            </>
          )}
        </nav>
        <div className="ms-auto flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setLang(lang === "fa" ? "en" : "fa")} aria-label="Language">
            <Languages /> {lang === "fa" ? "EN" : "فا"}
          </Button>
          {user ? (
            <Button variant="outline" size="sm" onClick={async () => { await supabase.auth.signOut(); navigate({ to: "/" }); }}>
              {t("signOut")}
            </Button>
          ) : (
            <Button variant="gold" size="sm" asChild><Link to="/auth">{t("signIn")}</Link></Button>
          )}
        </div>
      </div>
      <nav className="flex flex-wrap items-center gap-x-1 gap-y-1 border-t border-border px-3 py-2 md:hidden">
          {menu.map((m) => <MenuLink key={m.id} item={m} className={linkCls} activeClassName={active.className} />)}
          {user && (<>
          <Link to="/orders" className={linkCls} activeProps={active}>{t("navOrders")}</Link>
          <Link to="/account" className={linkCls} activeProps={active}>{t("navAccount")}</Link>
          <Link to="/support" className={linkCls} activeProps={active}>{t("navSupport")}</Link>
          {isAdmin && <Link to="/admin" className={linkCls} activeProps={active}>{t("navAdmin")}</Link>}
          </>)}
        </nav>
    </header>
  );
}
