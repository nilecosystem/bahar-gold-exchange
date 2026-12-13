import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Bot,
  ChevronDown,
  Coins,
  FileText,
  Gem,
  HelpCircle,
  Languages,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Package,
  Rocket,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";
import tokenMark from "@/assets/nile-token-logo-sm.png";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { landingSettingsQuery } from "@/lib/landing";
import { useI18n } from "@/lib/i18n";
import { MenuLink, useMenu } from "@/lib/menu";
import { useIsAdmin, useUser } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

export function BrandLogo({ logoUrl }: { logoUrl?: string | null }) {
  const { t, lang } = useI18n();
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label={t("brand")}>
      <img
        src={logoUrl || tokenMark}
        alt=""
        width={36}
        height={36}
        className="size-9 rounded-full border border-primary/30 object-cover shadow-gold"
      />
      <span className="flex flex-col leading-none">
        <span className="font-display text-lg font-semibold tracking-wide text-foreground">
          {lang === "fa" ? t("brand") : "NILE"}
        </span>
        <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-primary">
          {lang === "fa" ? "ECOSYSTEM" : "Ecosystem"}
        </span>
      </span>
    </Link>
  );
}

export function SiteHeader() {
  const { t, lang, setLang } = useI18n();
  const { data: settings } = useQuery(landingSettingsQuery);
  const logo = settings?.site_logo_url;
  const { user } = useUser();
  const isAdmin = useIsAdmin(user?.id);
  const navigate = useNavigate();
  const menu = useMenu("header");
  const [open, setOpen] = useState(false);

  const productItems = [
    { to: "/shop" as const, label: t("navShop"), icon: ShoppingBag },
    { to: "/crypto" as const, label: t("navCrypto"), icon: Coins },
    { to: "/invest" as const, label: t("navInvest"), icon: TrendingUp },
    { to: "/rates" as const, label: t("navRates"), icon: Gem },
    { to: "/assistant" as const, label: t("navAssistant"), icon: Bot },
  ];

  const ecosystemItems = [
    { to: "/tokens" as const, label: t("navTokens"), icon: Coins },
    { to: "/presale" as const, label: t("navPresale"), icon: Rocket },
    { to: "/roadmap" as const, label: t("navRoadmap"), icon: Map },
    { to: "/whitepaper" as const, label: t("navWhitepaper"), icon: FileText },
  ];

  const desktopLinkCls =
    "rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground";
  const desktopActive = {
    className: "rounded-lg px-3 py-2 text-sm font-semibold text-primary bg-gold-soft",
  };
  const mobileLinkCls =
    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface hover:text-foreground";
  const mobileActive = {
    className:
      "flex items-center gap-3 rounded-xl bg-gold-soft px-3 py-2.5 text-sm font-semibold text-primary",
  };

  return (
    <header className="site-header sticky top-0 z-40 border-b border-border bg-background/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <BrandLogo logoUrl={logo} />

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label={t("navigation")}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                {t("navProducts")} <ChevronDown className="size-4 opacity-70" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align={lang === "fa" ? "end" : "start"} className="w-60">
              {productItems.map((item) => (
                <DropdownMenuItem key={item.to} asChild>
                  <Link to={item.to} className="flex items-center gap-2.5 py-2">
                    <item.icon className="size-4 text-primary" />
                    <span>{item.label}</span>
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                {t("navEcosystem")} <ChevronDown className="size-4 opacity-70" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align={lang === "fa" ? "end" : "start"} className="w-60">
              {ecosystemItems.map((item) => (
                <DropdownMenuItem key={item.to} asChild>
                  <Link to={item.to} className="flex items-center gap-2.5 py-2">
                    <item.icon className="size-4 text-primary" />
                    <span>{item.label}</span>
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <Link to="/tokens" className={desktopLinkCls} activeProps={desktopActive}>
            {t("navTokens")}
          </Link>
          <Link to="/presale" className={desktopLinkCls} activeProps={desktopActive}>
            {t("navPresale")}
          </Link>
          <Link to="/crypto" className={desktopLinkCls} activeProps={desktopActive}>
            {t("navCrypto")}
          </Link>
          <Link to="/shop" className={desktopLinkCls} activeProps={desktopActive}>
            {t("navShop")}
          </Link>

          {menu
            .filter((m) => !["/tokens", "/presale", "/crypto", "/shop"].includes(m.href))
            .slice(0, 3)
            .map((m) => (
              <MenuLink
                key={m.id}
                item={m}
                className={desktopLinkCls}
                activeClassName={desktopActive.className}
              />
            ))}
        </nav>

        {/* Right / End actions */}
        <div className="flex items-center gap-2">
          <Button
            variant="glass"
            size="sm"
            onClick={() => setLang(lang === "fa" ? "en" : "fa")}
            aria-label="Language"
            className="gap-1.5"
          >
            <Languages className="size-4 text-primary" />
            <span>{lang === "fa" ? "EN" : "فا"}</span>
          </Button>

          <div className="hidden items-center gap-2 sm:flex">
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="glass" size="sm" className="max-w-[190px]">
                    <span className="truncate">{user.email || t("myAccountMenu")}</span>
                    <ChevronDown className="size-4 opacity-70" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem asChild>
                    <Link to="/account" className="flex items-center gap-2">
                      <LayoutDashboard className="size-4 text-primary" /> {t("navAccount")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/orders" className="flex items-center gap-2">
                      <Package className="size-4 text-primary" /> {t("navOrders")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/my-presale" className="flex items-center gap-2">
                      <Rocket className="size-4 text-primary" /> {t("navMyPresale")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/support" className="flex items-center gap-2">
                      <HelpCircle className="size-4 text-primary" /> {t("navSupport")}
                    </Link>
                  </DropdownMenuItem>
                  {isAdmin && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link to="/admin" className="flex items-center gap-2 text-primary">
                          <ShieldCheck className="size-4" /> {t("navAdmin")}
                        </Link>
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={async () => {
                      await supabase.auth.signOut();
                      navigate({ to: "/" });
                    }}
                    className="flex items-center gap-2 text-destructive focus:text-destructive"
                  >
                    <LogOut className="size-4" /> {t("signOut")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <>
                <Button variant="glass" size="sm" asChild>
                  <Link to="/auth">{t("signIn")}</Link>
                </Button>
                <Button variant="gold" size="sm" asChild>
                  <Link to="/auth">{t("getStarted")}</Link>
                </Button>
              </>
            )}
          </div>

          {/* Mobile Drawer Trigger */}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                variant="glass"
                size="icon"
                className="lg:hidden"
                aria-label={t("openNavigation")}
              >
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side={lang === "fa" ? "left" : "right"}
              className="w-[86vw] max-w-sm overflow-y-auto"
              aria-describedby={undefined}
            >
              <SheetHeader>
                <SheetTitle className="text-start">
                  <BrandLogo logoUrl={logo} />
                </SheetTitle>
              </SheetHeader>

              <nav className="mt-6 flex flex-col gap-1" onClick={() => setOpen(false)}>
                <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                  {t("navProducts")}
                </p>
                {productItems.map((item) => (
                  <Link key={item.to} to={item.to} className={mobileLinkCls} activeProps={mobileActive}>
                    <item.icon className="size-4 text-primary" /> {item.label}
                  </Link>
                ))}

                <p className="mt-4 px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                  {t("navEcosystem")}
                </p>
                {ecosystemItems.map((item) => (
                  <Link key={item.to} to={item.to} className={mobileLinkCls} activeProps={mobileActive}>
                    <item.icon className="size-4 text-primary" /> {item.label}
                  </Link>
                ))}

                {menu.length > 0 && (
                  <>
                    <p className="mt-4 px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                      {t("navigation")}
                    </p>
                    {menu.map((m) => (
                      <MenuLink
                        key={m.id}
                        item={m}
                        className={mobileLinkCls}
                        activeClassName={mobileActive.className}
                      />
                    ))}
                  </>
                )}

                <div className="my-4 border-t border-border" />

                {user ? (
                  <>
                    <Link to="/account" className={mobileLinkCls} activeProps={mobileActive}>
                      <LayoutDashboard className="size-4 text-primary" /> {t("navAccount")}
                    </Link>
                    <Link to="/orders" className={mobileLinkCls} activeProps={mobileActive}>
                      <Package className="size-4 text-primary" /> {t("navOrders")}
                    </Link>
                    <Link to="/my-presale" className={mobileLinkCls} activeProps={mobileActive}>
                      <Rocket className="size-4 text-primary" /> {t("navMyPresale")}
                    </Link>
                    <Link to="/support" className={mobileLinkCls} activeProps={mobileActive}>
                      <HelpCircle className="size-4 text-primary" /> {t("navSupport")}
                    </Link>
                    {isAdmin && (
                      <Link to="/admin" className={mobileLinkCls} activeProps={mobileActive}>
                        <ShieldCheck className="size-4 text-primary" /> {t("navAdmin")}
                      </Link>
                    )}
                    <Button
                      variant="outline"
                      className="mt-3 w-full justify-start gap-2 text-destructive hover:text-destructive"
                      onClick={async () => {
                        await supabase.auth.signOut();
                        navigate({ to: "/" });
                      }}
                    >
                      <LogOut className="size-4" /> {t("signOut")}
                    </Button>
                  </>
                ) : (
                  <div className="flex flex-col gap-2 pt-1">
                    <Button variant="gold" className="w-full" asChild>
                      <Link to="/auth">{t("getStarted")}</Link>
                    </Button>
                    <Button variant="glass" className="w-full" asChild>
                      <Link to="/auth">{t("signIn")}</Link>
                    </Button>
                  </div>
                )}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
