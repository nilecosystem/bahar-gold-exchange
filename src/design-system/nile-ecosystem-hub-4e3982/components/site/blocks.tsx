import type { ComponentType, ReactNode } from "react";
import { AlertTriangle, Info, ShieldAlert } from "lucide-react";
import { cn } from "@/design-system/nile-ecosystem-hub-4e3982/lib/utils";

export function PageHero({
  eyebrow,
  title,
  description,
  children,
  aside,
}: {
  eyebrow: string;
  title: ReactNode;
  description: ReactNode;
  children?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-hero">
      <div className="pointer-events-none absolute inset-0 grid-lines opacity-60" />
      <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-[1.3fr_1fr] lg:items-center">
        <div className="animate-rise space-y-6">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">{eyebrow}</p>
          <h1 className="text-4xl font-semibold leading-[1.05] sm:text-5xl lg:text-6xl">{title}</h1>
          <div className="max-w-2xl text-lg text-muted-foreground">{description}</div>
          {children && <div className="flex flex-wrap gap-3 pt-2">{children}</div>}
        </div>
        {aside && <div className="animate-rise">{aside}</div>}
      </div>
    </section>
  );
}

export function Section({
  id,
  eyebrow,
  title,
  description,
  children,
  className,
}: {
  id?: string;
  eyebrow?: string;
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={cn("mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-6 md:py-20", className)}>
      {(eyebrow || title || description) && (
        <div className="mb-10 max-w-3xl space-y-3">
          {eyebrow && <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">{eyebrow}</p>}
          {title && <h2 className="text-3xl font-semibold sm:text-4xl">{title}</h2>}
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

const NOTICE_STYLES = {
  info: { icon: Info, cls: "border-accent/30 bg-electric-soft", iconCls: "text-accent" },
  warning: { icon: AlertTriangle, cls: "border-warning/30 bg-warning/10", iconCls: "text-warning" },
  risk: { icon: ShieldAlert, cls: "border-destructive/30 bg-destructive/10", iconCls: "text-destructive" },
};

export function Notice({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: keyof typeof NOTICE_STYLES;
  title: string;
  children?: ReactNode;
  className?: string;
}) {
  const s = NOTICE_STYLES[tone];
  return (
    <div role="note" className={cn("flex gap-3 rounded-xl border p-4", s.cls, className)}>
      <s.icon className={cn("mt-0.5 size-5 shrink-0", s.iconCls)} />
      <div className="space-y-1 text-sm">
        <p className="font-semibold text-foreground">{title}</p>
        {children && <div className="text-muted-foreground">{children}</div>}
      </div>
    </div>
  );
}

export function RiskDisclosure({ children }: { children?: ReactNode }) {
  return (
    <Notice tone="risk" title="Risk disclosure">
      {children ?? (
        <>
          Digital assets are highly volatile and can lose all of their value. Past performance and projections are not
          guarantees. Only use funds you can afford to lose, and read the full{" "}
          <a href="/legal/risk" className="text-foreground underline">risk disclosure</a>.
        </>
      )}
    </Notice>
  );
}

export function FeatureCard({
  icon: Icon,
  title,
  children,
}: {
  icon?: ComponentType<{ className?: string }>;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="card-panel h-full p-6">
      {Icon && (
        <div className="mb-4 inline-flex size-10 items-center justify-center rounded-lg bg-gold-soft">
          <Icon className="size-5 text-primary" />
        </div>
      )}
      <h3 className="mb-2 font-sans text-base font-semibold">{title}</h3>
      <div className="text-sm leading-relaxed text-muted-foreground">{children}</div>
    </div>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-border p-8 text-center">
      <p className="font-medium">{title}</p>
      {children && <div className="mt-2 text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}
