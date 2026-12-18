import { PdfDocumentLink } from "@/components/PdfDocumentLink";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AlertTriangle, BadgeCheck, Box, CheckCircle2, Circle, Clock, Copy, DollarSign, ExternalLink, FileText, Hash, Layers, Rocket, Tag, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { formatDate, useI18n, type DictKey } from "@/lib/i18n";
import { useUser } from "@/lib/auth";
import { pick } from "@/lib/landing";
import { TokenArt } from "@/components/NileToken";
import { useSiteFileSrc } from "@/lib/uploads";
import {
  REGION_COUNTRIES, contractView, countryName, explorerUrl, formatSupply, myWaitlistQuery, networkLabel,
  waitlistErrorKey, waitlistRegionsQuery, type PublicToken, type RoadmapItem, type TokenDocument,
} from "@/lib/tokens";

/** Token artwork: the token's own image, the owner's NILE art for the featured token, otherwise a monogram. */
/** `adminPreview` retrieves a local preview using the administrator session. */
export function TokenImage({ token, featured, className, adminPreview = false }: { token: Pick<PublicToken, "symbol" | "image_url">; featured?: boolean; className?: string; adminPreview?: boolean }) {
  const src = useSiteFileSrc(token.image_url, adminPreview);
  if (src) return <img src={src} alt={token.symbol} width={320} height={320} loading="lazy" className={`object-contain ${className ?? ""}`} />;
  if (featured) return <TokenArt className={`object-contain ${className ?? ""}`} />;
  return (
    <div aria-hidden className={`grid aspect-square place-items-center rounded-full border-4 border-primary/50 bg-gradient-to-br from-primary/25 to-emerald/20 font-black text-primary ${className ?? ""}`}>
      <span className="text-2xl">{token.symbol.slice(0, 4)}</span>
    </div>
  );
}

export function TokenStatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  return <Badge variant={status === "live" ? "default" : "outline"}>{t(`tkSt_${status}` as DictKey)}</Badge>;
}

/** Glass facts card driven by the token registry. Unknown values read "Not configured", never invented. */
export function TokenFactsCard({ token, presale }: { token: PublicToken; presale?: React.ReactNode }) {
  const { t, lang } = useI18n();
  const contract = contractView(token);
  const net = networkLabel(token.network, token.standard);
  const facts: { icon: typeof Tag; label: string; value: React.ReactNode }[] = [
    { icon: Tag, label: t("tkName"), value: token.name },
    { icon: DollarSign, label: t("tkSymbol"), value: <span dir="ltr">{token.symbol}</span> },
    { icon: Layers, label: t("tkMaxSupply"), value: token.max_supply != null ? <span dir="ltr">{formatSupply(token.max_supply, lang)} {token.symbol}</span> : t("tkNotConfigured") },
    { icon: Box, label: t("tkNetwork"), value: net ? <span dir="ltr">{net}</span> : t("tkNotConfigured") },
    { icon: Hash, label: t("tkDecimals"), value: token.network && token.standard ? <span dir="ltr">{token.decimals}</span> : t("tkNotConfigured") },
    { icon: Rocket, label: t("tkPresale"), value: presale ?? t("tkComingSoon") },
  ];
  return (
    <dl className="glass grid gap-x-6 gap-y-5 rounded-2xl border border-emerald/40 p-5 shadow-emerald sm:grid-cols-2 md:p-6">
      {facts.map((f) => (
        <Fact key={f.label} icon={f.icon} label={f.label}><dd className="break-words font-bold">{f.value}</dd></Fact>
      ))}
      <Fact icon={contract.kind === "address" ? BadgeCheck : AlertTriangle} label={t("tkContract")}>
        {contract.kind === "address" ? (
          <dd className="space-y-1">
            <span className="block break-all font-mono text-sm font-bold" dir="ltr">{contract.address}</span>
            <span className="flex flex-wrap gap-3 text-xs">
              <button type="button" className="inline-flex items-center gap-1 text-primary hover:underline" onClick={async () => { await navigator.clipboard.writeText(contract.address); toast.success(t("copied")); }}>
                <Copy className="size-3.5" />{t("copy")}
              </button>
              {explorerUrl(token.network, contract.address) && (
                <a href={explorerUrl(token.network, contract.address)!} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline"><ExternalLink className="size-3.5" />{t("lnViewExplorer")}</a>
              )}
            </span>
          </dd>
        ) : (
          <dd className="font-bold tracking-wide" dir="ltr">{t(`tkCs_${contract.status}` as DictKey)}</dd>
        )}
      </Fact>
    </dl>
  );
}

function Fact({ icon: Icon, label, children }: { icon: typeof Tag; label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="grid size-11 shrink-0 place-items-center rounded-full border border-primary/50 bg-background/60 text-primary"><Icon className="size-5" /></span>
      <div className="min-w-0"><dt className="text-xs text-muted-foreground">{label}</dt>{children}</div>
    </div>
  );
}

export function RoadmapTimeline({ items, emptyKey = "rmEmpty" }: { items: RoadmapItem[]; emptyKey?: DictKey }) {
  const { t, lang } = useI18n();
  const visible = items.filter((i) => i.visible);
  if (visible.length === 0) return <p className="glass rounded-xl border border-dashed border-primary/50 p-5 text-sm text-muted-foreground">{t(emptyKey)}</p>;
  return (
    <ol className="space-y-4 border-s-2 border-primary/40 ps-6">
      {visible.map((s, i) => {
        const Icon = s.status === "done" ? CheckCircle2 : s.status === "in_progress" ? Clock : Circle;
        return (
          <li key={s.id} className="relative">
            <span className={`absolute -start-[2.05rem] top-1 grid size-6 place-items-center rounded-full text-xs font-bold ${s.status === "done" ? "bg-emerald text-background" : s.status === "in_progress" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{i + 1}</span>
            <div className="glass rounded-xl border border-border p-4">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold">{pick(lang, s.title_fa, s.title_en)}</h3>
                <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground"><Icon className="size-3" />{t(`rmSt_${s.status}` as DictKey)}</span>
                {(s.period_fa || s.period_en) && <span className="text-xs text-primary">{pick(lang, s.period_fa, s.period_en)}</span>}
              </div>
              {(s.body_fa || s.body_en) && <p className="mt-1 text-sm leading-6 text-muted-foreground">{pick(lang, s.body_fa, s.body_en)}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function DocumentList({ docs, emptyKey = "docEmpty" }: { docs: TokenDocument[]; emptyKey?: DictKey }) {
  const { t, lang } = useI18n();
  const published = docs.filter((d) => d.published && d.url);
  if (published.length === 0) return <p className="glass rounded-xl border border-dashed border-primary/50 p-5 text-sm text-muted-foreground">{t(emptyKey)}</p>;
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {published.map((d) => (
        <li key={d.id}>
          <PdfDocumentLink url={d.url!} title={pick(lang, d.title_fa, d.title_en)} className="glass flex h-full gap-3 rounded-2xl border border-border p-4 transition hover:border-primary/60">
            <FileText className="mt-0.5 size-7 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="text-xs text-emerald">{t(`docK_${d.kind}` as DictKey)}{d.version && <span dir="ltr"> · v{d.version}</span>}</p>
              <h3 className="font-bold">{pick(lang, d.title_fa, d.title_en)}</h3>
              {(d.summary_fa || d.summary_en) && <p className="mt-1 text-sm leading-6 text-muted-foreground">{pick(lang, d.summary_fa, d.summary_en)}</p>}
              {d.published_at && <p className="mt-2 text-xs text-muted-foreground">{t("docPublishedAt")} {formatDate(d.published_at, lang)}</p>}
            </div>
            <ExternalLink className="ms-auto size-4 shrink-0 text-muted-foreground" />
          </PdfDocumentLink>
        </li>
      ))}
    </ul>
  );
}

/**
 * Waitlist registration. Interest only: it never grants eligibility or presale access.
 * Regions are opened/closed by the admin; closed regions show the licensing notice.
 */
export function WaitlistPanel({ token }: { token: Pick<PublicToken, "id" | "symbol"> }) {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const { user, loading } = useUser();
  const { data: regions = [] } = useQuery(waitlistRegionsQuery);
  const { data: mine = [] } = useQuery(myWaitlistQuery(user?.id));
  const entry = mine.find((m) => m.token_id === token.id);
  const [region, setRegion] = useState("");
  const [country, setCountry] = useState("");
  const [busy, setBusy] = useState(false);
  const refresh = () => qc.invalidateQueries({ queryKey: ["token_waitlist"] });
  const join = async () => {
    if (!region || !country) { toast.error(t("wlPick")); return; }
    setBusy(true);
    const { error } = await supabase.from("token_waitlist").insert({ token_id: token.id, region, country_code: country });
    setBusy(false);
    if (error) { toast.error(t(waitlistErrorKey(error.message + (error.code ?? "")))); return; }
    toast.success(t("wlJoined")); refresh();
  };
  const leave = async () => {
    if (!entry) return;
    const { error } = await supabase.from("token_waitlist").delete().eq("id", entry.id);
    if (error) { toast.error(t("genericError")); return; }
    toast.success(t("wlLeft")); refresh();
  };
  const sel = "w-full rounded-md border border-input bg-background p-2 text-sm";
  return (
    <div className="glass space-y-4 rounded-2xl border border-primary/40 p-5">
      <p className="flex items-start gap-2 text-sm leading-6 text-muted-foreground"><AlertTriangle className="mt-1 size-4 shrink-0 text-primary" />{t("wlDisclaimer")}</p>
      <ul className="grid gap-3 sm:grid-cols-3">
        {regions.map((r) => (
          <li key={r.key} className={`rounded-xl border p-3 text-sm ${r.open ? "border-emerald/50" : "border-border"}`}>
            <p className="font-bold">{pick(lang, r.name_fa, r.name_en)}</p>
            <p className={`mt-1 text-xs ${r.open ? "text-emerald" : "text-muted-foreground"}`}>{r.open ? t("wlOpen") : t("wlClosed")}</p>
          </li>
        ))}
      </ul>
      {loading ? null : !user ? (
        <Button variant="gold" asChild><Link to="/auth">{t("wlSignIn")}</Link></Button>
      ) : entry ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald/50 p-3 text-sm">
          <span className="flex items-center gap-2"><Users className="size-4 text-emerald" />{t("wlRegistered")} · {pick(lang, regions.find((r) => r.key === entry.region)?.name_fa, regions.find((r) => r.key === entry.region)?.name_en)} · {countryName(entry.country_code, lang)}</span>
          <Button size="sm" variant="outline" onClick={leave}>{t("wlLeave")}</Button>
        </div>
      ) : regions.some((r) => r.open) ? (
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="space-y-1 text-sm"><span>{t("wlRegion")}</span>
            <select className={sel} value={region} onChange={(e) => { setRegion(e.target.value); setCountry(""); }}>
              <option value="">—</option>
              {regions.filter((r) => r.open).map((r) => <option key={r.key} value={r.key}>{pick(lang, r.name_fa, r.name_en)}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-sm"><span>{t("wlCountry")}</span>
            <select className={sel} value={country} disabled={!region} onChange={(e) => setCountry(e.target.value)}>
              <option value="">—</option>
              {(region ? REGION_COUNTRIES[region] ?? Object.values(REGION_COUNTRIES).flat() : []).map((c) => ({ c, n: countryName(c, lang) })).sort((a, b) => a.n.localeCompare(b.n, lang)).map(({ c, n }) => <option key={c} value={c}>{n}</option>)}
            </select>
          </label>
          <Button variant="gold" disabled={busy} onClick={join}>{t("wlJoin")} {token.symbol}</Button>
        </div>
      ) : (
        <p className="rounded-lg border border-dashed border-primary/50 p-3 text-sm text-primary">{t("wlAllClosed")}</p>
      )}
    </div>
  );
}
