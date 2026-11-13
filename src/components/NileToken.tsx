import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, BarChart3, Box, DollarSign, FileText, Gift, Globe2, Layers, Map, Rocket, ShieldCheck, Star, Tag, Users, Video, Zap, type LucideIcon } from "lucide-react";
import coinAsset from "@/assets/nile-token-coin.webp.asset.json";
import { useI18n } from "@/lib/i18n";
import { landingSettingsQuery, pick, useLandingItems } from "@/lib/landing";

export const ICON_MAP: Record<string, LucideIcon> = {
  zap: Zap, shield: ShieldCheck, globe: Globe2, chart: BarChart3, tag: Tag, dollar: DollarSign, layers: Layers,
  alert: AlertTriangle, box: Box, rocket: Rocket, map: Map, file: FileText, video: Video, star: Star, users: Users, gift: Gift,
};
export const iconFor = (name: string | null | undefined, fallback: LucideIcon = Star) => (name && ICON_MAP[name]) || fallback;

/** The owner's NILE Token artwork (admin-replaceable). */
export function TokenArt({ className, eager }: { className?: string; eager?: boolean }) {
  const { data } = useQuery(landingSettingsQuery);
  return (
    <img
      src={data?.token_image_url || coinAsset.url}
      alt="NILE Token"
      width={600}
      height={620}
      loading={eager ? "eager" : "lazy"}
      className={className}
    />
  );
}

/** Glass card listing the admin-managed token facts. */
export function TokenFacts({ id }: { id?: string }) {
  const { lang } = useI18n();
  const items = useLandingItems()("token_fact");
  return (
    <dl id={id} className="glass grid gap-x-6 gap-y-5 rounded-2xl border border-emerald/40 p-5 shadow-emerald sm:grid-cols-2 md:p-6">
      {items.map((f) => {
        const Icon = iconFor(f.icon);
        return (
          <div key={f.id} className="flex min-w-0 items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-full border border-primary/50 bg-background/60 text-primary"><Icon className="size-5" /></span>
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">{pick(lang, f.title_fa, f.title_en)}</dt>
              <dd className="break-words font-bold" dir="auto">{pick(lang, f.value_fa, f.value_en)}</dd>
            </div>
          </div>
        );
      })}
    </dl>
  );
}
