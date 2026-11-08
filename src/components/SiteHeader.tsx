import { Link, useNavigate } from "@tanstack/react-router";
import { Languages } from "lucide-react";
import emblem from "@/assets/nili-emblem.webp";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { useIsAdmin, useUser } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

export function SiteHeader() {
  const { t, lang, setLang } = useI18n();
  const { user } = useUser();
  const isAdmin = useIsAdmin(user?.id);
  const navigate = useNavigate();
  const linkCls = "rounded-md px-2 py-1 text-sm text-muted-foreground hover:text-foreground";
  const active = { className: "rounded-md px-2 py-1 text-sm text-primary font-semibold" };

  return (
    <header className="site-header sticky top-0 z-40 border-b border-primary/25 bg-background/80 shadow-gold backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <Link to="/" className="flex items-center gap-2 font-bold text-primary">
          <img src={emblem} alt="" width={32} height={32} className="size-8 rounded-lg" />
          <span>{t("brand")}</span>
        </Link>
        <nav className="hidden flex-1 items-center gap-1 md:flex">
          <Link to="/" className={linkCls} activeProps={active} activeOptions={{ exact: true }}>{t("navPrices")}</Link>
          <Link to="/gold" className={linkCls} activeProps={active}>{t("navGold")}</Link>
          <Link to="/shop" className={linkCls} activeProps={active}>{t("navShop")}</Link>
          <Link to="/rates" className={linkCls} activeProps={active}>{t("navRates")}</Link>
          <Link to="/rules" className={linkCls} activeProps={active}>{t("navRules")}</Link>
          <Link to="/assistant" className={linkCls} activeProps={active}>{t("assistant")}</Link>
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
      <nav className="flex gap-1 overflow-x-auto border-t border-border px-3 py-2 md:hidden">
          <Link to="/" className={linkCls} activeProps={active} activeOptions={{ exact: true }}>{t("navPrices")}</Link>
          <Link to="/gold" className={linkCls} activeProps={active}>{t("navGold")}</Link>
          <Link to="/shop" className={linkCls} activeProps={active}>{t("navShop")}</Link>
          <Link to="/rates" className={linkCls} activeProps={active}>{t("navRates")}</Link>
          <Link to="/rules" className={linkCls} activeProps={active}>{t("navRules")}</Link>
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
