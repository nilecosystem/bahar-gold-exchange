import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Menu, ChevronDown, LayoutDashboard, ShieldCheck, LogOut } from "lucide-react";
import { Button } from "@/design-system/nile-ecosystem-hub-4e3982/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/design-system/nile-ecosystem-hub-4e3982/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/design-system/nile-ecosystem-hub-4e3982/components/ui/dropdown-menu";
import { useAuth, useMyRoles, useSignOut } from "@/design-system/nile-ecosystem-hub-4e3982/lib/auth";
import { PRODUCTS, SITE } from "@/design-system/nile-ecosystem-hub-4e3982/lib/site";
import { getSiteSettings } from "@/design-system/nile-ecosystem-hub-4e3982/lib/public-data.functions";
import coin from "@/design-system/nile-ecosystem-hub-4e3982/assets/nile-token-logo-sm.png";
import nileNight from "@/design-system/nile-ecosystem-hub-4e3982/assets/hero-nile-night.jpg";

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="Nile Ecosystem home">
      <img src={coin} alt="" width={36} height={36} className="h-9 w-9" />
      <span className="flex flex-col leading-none">
        <span className="font-display text-lg font-semibold tracking-wide text-foreground">NILE</span>
        <span className="text-[10px] uppercase tracking-[0.28em] text-primary">Ecosystem</span>
      </span>
    </Link>
  );
}

const MAIN_LINKS = [
  { to: "/token", label: "NILE Token" },
  { to: "/presale", label: "Presale" },
  { to: "/education", label: "Education" },
  { to: "/news", label: "News" },
  { to: "/support", label: "Support" },
] as const;

function AccountControls({ onNavigate }: { onNavigate?: () => void }) {
  const { user, ready } = useAuth();
  const { data: roles } = useMyRoles();
  const signOut = useSignOut();
  if (!ready) return <div className="h-10 w-24" />;
  if (!user) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Button asChild variant="glass" onClick={onNavigate}>
          <Link to="/auth">Sign in</Link>
        </Button>
        <Button asChild variant="gold" onClick={onNavigate}>
          <Link to="/auth">Get started</Link>
        </Button>
      </div>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="glass" className="max-w-[200px]">
          <span className="truncate">{user.email}</span>
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem asChild>
          <Link to="/dashboard" onClick={onNavigate}>
            <LayoutDashboard /> My dashboard
          </Link>
        </DropdownMenuItem>
        {roles && roles.length > 0 && (
          <DropdownMenuItem asChild>
            <Link to="/admin" onClick={onNavigate}>
              <ShieldCheck /> Founder Dashboard
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => signOut()}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="text-muted-foreground hover:text-foreground">
                Products <ChevronDown />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-72">
              {PRODUCTS.map((p) => (
                <DropdownMenuItem key={p.key} asChild>
                  <Link to={p.to} className="flex items-start gap-3 py-2">
                    <p.icon className="mt-0.5 text-primary" />
                    <span>
                      <span className="block font-medium">{p.name}</span>
                      <span className="block text-xs text-muted-foreground">{p.status}</span>
                    </span>
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          {MAIN_LINKS.map((l) => (
            <Button key={l.to} asChild variant="ghost" className="text-muted-foreground hover:text-foreground">
              <Link to={l.to} activeProps={{ className: "text-foreground" }}>
                {l.label}
              </Link>
            </Button>
          ))}
        </nav>
        <div className="hidden lg:block">
          <AccountControls />
        </div>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
              <Menu className="size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-[86vw] max-w-sm overflow-y-auto bg-background">
            <SheetHeader>
              <SheetTitle className="text-left">
                <Logo />
              </SheetTitle>
            </SheetHeader>
            <div className="mt-6 flex flex-col gap-1 px-4">
              <p className="px-3 pb-1 text-xs uppercase tracking-widest text-muted-foreground">Products</p>
              {PRODUCTS.map((p) => (
                <Link
                  key={p.key}
                  to={p.to}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-3 py-3 text-foreground hover:bg-muted"
                >
                  <p.icon className="size-4 text-primary" /> {p.name}
                </Link>
              ))}
              <p className="mt-4 px-3 pb-1 text-xs uppercase tracking-widest text-muted-foreground">Explore</p>
              {MAIN_LINKS.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-3 text-foreground hover:bg-muted"
                >
                  {l.label}
                </Link>
              ))}
              <div className="mt-6 px-3 pb-8">
                <AccountControls onNavigate={() => setOpen(false)} />
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}

function SiteFooter() {
  const { data: settings } = useQuery({
    queryKey: ["site-settings"],
    queryFn: () => getSiteSettings(),
    staleTime: 5 * 60_000,
  });
  const email = settings?.contact_email || SITE.defaultEmail;
  const socials = Object.entries(settings?.social_links ?? {});

  return (
    <footer className="border-t border-border bg-surface/85 backdrop-blur">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div className="space-y-4">
          <Logo />
          <p className="text-sm text-muted-foreground">{SITE.tagline}.</p>
          <a href={`mailto:${email}`} className="block text-sm text-primary hover:underline">
            {email}
          </a>
          {socials.length > 0 && (
            <div className="flex flex-wrap gap-3 text-sm">
              {socials.map(([k, v]) => (
                <a key={k} href={v} target="_blank" rel="noopener noreferrer" className="capitalize text-muted-foreground hover:text-foreground">
                  {k}
                </a>
              ))}
            </div>
          )}
        </div>
        <div>
          <h3 className="mb-3 font-sans text-sm font-semibold">Products</h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {PRODUCTS.map((p) => (
              <li key={p.key}>
                <Link to={p.to} className="hover:text-foreground">{p.name}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-3 font-sans text-sm font-semibold">Resources</h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/education" className="hover:text-foreground">Education Center</Link></li>
            <li><Link to="/news" className="hover:text-foreground">News & announcements</Link></li>
            <li><Link to="/support" className="hover:text-foreground">Support</Link></li>
            <li><Link to="/dashboard" className="hover:text-foreground">My account</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 font-sans text-sm font-semibold">Legal</h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/legal/$doc" params={{ doc: "terms" }} className="hover:text-foreground">Terms of service</Link></li>
            <li><Link to="/legal/$doc" params={{ doc: "privacy" }} className="hover:text-foreground">Privacy policy</Link></li>
            <li><Link to="/legal/$doc" params={{ doc: "risk" }} className="hover:text-foreground">Risk disclosure</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <p className="mx-auto max-w-7xl px-4 py-6 text-xs leading-relaxed text-muted-foreground sm:px-6">
          Nile Ecosystem is not a licensed bank and does not currently accept deposits, sell tokens or offer
          investment products. Digital assets are volatile and you can lose all of the money you put in. Nothing on
          this site is financial advice or a promise of returns. © {new Date().getFullYear()} Nile Ecosystem.
        </p>
      </div>
    </footer>
  );
}

export function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <img src={nileNight} alt="" width={1920} height={1088} className="h-full w-full object-cover object-[70%_center] opacity-40" />
        <div className="absolute inset-0 bg-backdrop" />
      </div>
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
