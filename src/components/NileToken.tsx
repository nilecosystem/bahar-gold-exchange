import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, BarChart3, Box, DollarSign, FileText, Gift, Globe2, Layers, Map, Rocket, ShieldCheck, Star, Tag, Users, Video, Zap, type LucideIcon } from "lucide-react";
import coinAsset from "@/assets/nile-token-coin.webp.asset.json";
import { landingSettingsQuery } from "@/lib/landing";
import { publicTokensQuery } from "@/lib/tokens";
import { TokenFactsCard } from "@/components/TokenCards";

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

/** The featured token (first visible registry entry) — the homepage and /presale read it from the token registry. */
export function useFeaturedToken() {
  const { data, isFetched } = useQuery(publicTokensQuery);
  return { token: data?.[0] ?? null, isFetched };
}

/** Facts card for the featured token, sourced only from the token registry. */
export function TokenFacts() {
  const { token, isFetched } = useFeaturedToken();
  if (!token) return isFetched ? null : <div className="glass h-48 animate-pulse rounded-2xl border border-emerald/40" />;
  return <TokenFactsCard token={token} />;
}
