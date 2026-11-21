import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { SiteLayout } from "@/design-system/nile-ecosystem-hub-4e3982/components/site/SiteLayout";
import { ReferralAutoClaim } from "@/design-system/nile-ecosystem-hub-4e3982/components/account/ReferralAutoClaim";

const TABS = [
  { to: "/dashboard", label: "Overview" },
  { to: "/investments", label: "Investments" },
  { to: "/referrals", label: "Referrals" },
  { to: "/security", label: "Security" },
  { to: "/tickets", label: "Support tickets" },
] as const;

export function AccountShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <SiteLayout>
      <ReferralAutoClaim />
      <div className="border-b border-border bg-surface">
        <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
          <h1 className="text-3xl font-semibold">{title}</h1>
          <nav className="-mb-px mt-6 flex gap-1 overflow-x-auto" aria-label="Account">
            {TABS.map((t) => (
              <Link
                key={t.to}
                to={t.to}
                className="whitespace-nowrap border-b-2 border-transparent px-4 py-3 text-sm text-muted-foreground hover:text-foreground"
                activeProps={{ className: "border-primary! text-foreground!" }}
              >
                {t.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</div>
    </SiteLayout>
  );
}
