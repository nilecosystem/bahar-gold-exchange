import type { ComponentType, ReactNode } from "react";
import { AlertTriangle, Info, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";

/** Editorial luxury hero container with architectural grid lines and ambient glow. */
export function PageHero({
  eyebrow,
  title,
  description,
  children,
  aside,
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  aside?: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("relative overflow-hidden border-b border-border bg-hero", className)}>
      <div className="pointer-events-none absolute inset-0 grid-lines opacity-55" />
      <div
        className={cn(
          "relative mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:py-16",
          aside ? "lg:grid-cols-[1.25fr_1fr] lg:items-center" : "",
        )}
      >
        <div className="animate-rise space-y-5">
          {eyebrow && (
            <p className="inline-flex items-center gap-2 rounded-full border border-primary/35 bg-gold-soft px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-primary">
              {eyebrow}
            </p>
          )}
          <h1 className="text-gradient-gold text-3xl font-semibold leading-[1.12] sm:text-5xl">
            {title}
          </h1>
          {description && (
            <div className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {description}
            </div>
          )}
          {children && <div className="flex flex-wrap gap-3 pt-1">{children}</div>}
        </div>
        {aside && <div className="animate-rise">{aside}</div>}
      </div>
    </section>
  );
}

/** Standard spacious section wrapper with optional editorial eyebrow, title, and description. */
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
    <section id={id} className={cn("mx-auto max-w-7xl scroll-mt-24 px-4 py-12 sm:px-6 md:py-16", className)}>
      {(eyebrow || title || description) && (
        <div className="mb-8 max-w-3xl space-y-2.5">
          {eyebrow && (
            <p className="text-xs font-semibold uppercase tracking-[0.26em] text-electric">{eyebrow}</p>
          )}
          {title && <h2 className="text-gradient-gold text-2xl font-semibold sm:text-4xl">{title}</h2>}
          {description && <p className="text-sm leading-7 text-muted-foreground sm:text-base">{description}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

const NOTICE_STYLES = {
  info: { icon: Info, cls: "border-electric/30 bg-electric-soft", iconCls: "text-electric" },
  warning: { icon: AlertTriangle, cls: "border-warning/30 bg-warning/10", iconCls: "text-warning" },
  risk: { icon: ShieldAlert, cls: "border-destructive/30 bg-destructive/10", iconCls: "text-destructive" },
  gold: { icon: Info, cls: "border-primary/35 bg-gold-soft", iconCls: "text-primary" },
};

/** Contextual callout banner for notices, warnings, and disclosures. */
export function Notice({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: keyof typeof NOTICE_STYLES;
  title?: string;
  children?: ReactNode;
  className?: string;
}) {
  const s = NOTICE_STYLES[tone];
  return (
    <div role="note" className={cn("flex gap-3 rounded-xl border p-4", s.cls, className)}>
      <s.icon className={cn("mt-0.5 size-5 shrink-0", s.iconCls)} />
      <div className="space-y-1 text-sm">
        {title && <p className="font-semibold text-foreground">{title}</p>}
        {children && <div className="leading-relaxed text-muted-foreground">{children}</div>}
      </div>
    </div>
  );
}

/** Luxury surface card with icon badge for ecosystem pillars and features. */
export function FeatureCard({
  icon: Icon,
  title,
  children,
  className,
}: {
  icon?: ComponentType<{ className?: string }>;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("card-panel h-full p-6 transition hover:border-primary/35", className)}>
      {Icon && (
        <div className="mb-4 inline-flex size-10 items-center justify-center rounded-lg border border-primary/25 bg-gold-soft">
          <Icon className="size-5 text-primary" />
        </div>
      )}
      <h3 className="mb-2 font-sans text-base font-semibold text-foreground">{title}</h3>
      <div className="text-sm leading-relaxed text-muted-foreground">{children}</div>
    </div>
  );
}

/** Crisp KPI stat tile for token metrics, rates, and dashboards. */
export function Stat({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <div className={cn("rounded-xl border border-border bg-surface/80 p-4", className)}>
      <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="tabular mt-1.5 font-display text-2xl font-semibold text-foreground">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
