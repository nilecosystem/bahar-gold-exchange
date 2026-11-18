import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, ExternalLink, Lock, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { TablesUpdate } from "@/integrations/supabase/types";
import { formatDate, useI18n, type DictKey } from "@/lib/i18n";
import { isEvmAddress } from "@/lib/landing";
import { toDataUrl } from "@/components/LandingAdmin";
import { CONTRACT_STATUSES, countryName, countrySaleAllowed, tokenSlug } from "@/lib/tokens";
import { TokenImage } from "@/components/TokenCards";
import {
  COMPLIANCE_STATUSES, CONTINENTS, GEO_STATUSES, LAUNCH_SWITCHES, TOKEN_STATUSES,
  complianceQuery, geoRulesQuery, isCountryCode, isTokenSymbol, launchAuditQuery, launchBlockers,
  launchControlsQuery, tokensAdminQuery, type LaunchSwitch,
} from "@/lib/launch";

const card = "space-y-4 rounded-xl border border-border bg-card p-5";
const sel = "rounded-md border border-input bg-background p-2 text-sm";

export function LaunchAdmin() {
  const { t } = useI18n();
  return (
    <div className="space-y-6">
      <p className="rounded-lg border border-border bg-muted/40 p-3 text-sm text-muted-foreground">{t("lcIntro")}</p>
      <SwitchesCard />
      <ComplianceCard />
      <TokensCard />
      <GeoCard />
      <AuditCard />
    </div>
  );
}

function useRefresh() {
  const qc = useQueryClient();
  return (...keys: (readonly unknown[])[]) => { keys.forEach((k) => qc.invalidateQueries({ queryKey: k })); qc.invalidateQueries({ queryKey: launchAuditQuery.queryKey }); };
}

function SwitchesCard() {
  const { t } = useI18n();
  const refresh = useRefresh();
  const { data } = useQuery(launchControlsQuery);
  const { data: items = [] } = useQuery(complianceQuery);
  const blockers = launchBlockers(items);
  const labels: Record<LaunchSwitch, DictKey> = { presale_sales_enabled: "lcSales", token_distribution_enabled: "lcDistribution", airdrop_claims_enabled: "lcAirdrop" };
  const toggle = async (k: LaunchSwitch, v: boolean) => {
    const { error } = await supabase.from("launch_controls").update({ [k]: v } as TablesUpdate<"launch_controls">).eq("id", 1);
    if (error) { toast.error(error.message.includes("LAUNCH_BLOCKED") ? t("lcBlockedMsg") : t("genericError")); return; }
    toast.success(t("saved")); refresh(launchControlsQuery.queryKey);
  };
  return (
    <section className={card}>
      <h2 className="flex items-center gap-2 text-lg font-semibold"><Lock className="size-5" />{t("lcSwitches")}</h2>
      {LAUNCH_SWITCHES.map((k) => (
        <label key={k} className="flex items-center justify-between gap-3 text-sm">
          <span>{t(labels[k])}</span>
          <Switch checked={!!data?.[k]} disabled={!data?.[k] && blockers.length > 0} onCheckedChange={(v) => toggle(k, v)} aria-label={t(labels[k])} />
        </label>
      ))}
      {blockers.length > 0
        ? <p className="text-sm text-muted-foreground">{t("lcBlockedBy")} {blockers.length}</p>
        : <p className="flex items-center gap-1 text-sm text-primary"><ShieldCheck className="size-4" />{t("lcReady")}</p>}
    </section>
  );
}

function ComplianceCard() {
  const { t, lang } = useI18n();
  const refresh = useRefresh();
  const { data: items = [] } = useQuery(complianceQuery);
  const patch = async (id: string, p: { status?: string; notes?: string | null; evidence_url?: string | null; required?: boolean }) => {
    if (p.evidence_url && !/^https:\/\//.test(p.evidence_url)) { toast.error(t("lcHttps")); return; }
    const { error } = await supabase.from("compliance_items").update(p).eq("id", id);
    if (error) { toast.error(t("genericError")); return; }
    toast.success(t("saved")); refresh(complianceQuery.queryKey, launchControlsQuery.queryKey);
  };
  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">{t("lcCompliance")}</h2>
      <p className="text-sm text-muted-foreground">{t("lcComplianceHint")}</p>
      {items.map((i) => (
        <div key={i.id} className="space-y-2 rounded-lg border border-border p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium">{lang === "fa" ? i.title_fa : i.title_en}</span>
            <div className="flex items-center gap-2">
              <Badge variant={i.status === "approved" ? "default" : "outline"}>{t(`lcSt_${i.status}` as DictKey)}</Badge>
              <select className={sel} aria-label={`${t("status")} · ${i.title_en}`} value={i.status} onChange={(e) => patch(i.id, { status: e.target.value })}>
                {COMPLIANCE_STATUSES.map((s) => <option key={s} value={s}>{t(`lcSt_${s}` as DictKey)}</option>)}
              </select>
            </div>
          </div>
          <Textarea defaultValue={i.notes ?? ""} placeholder={t("lcNotes")} onBlur={(e) => e.target.value !== (i.notes ?? "") && patch(i.id, { notes: e.target.value || null })} />
          <Input dir="ltr" defaultValue={i.evidence_url ?? ""} placeholder={t("lcEvidence")} onBlur={(e) => e.target.value !== (i.evidence_url ?? "") && patch(i.id, { evidence_url: e.target.value.trim() || null })} />
          {i.decided_at && <p className="text-xs text-muted-foreground">{t("lcDecided")} {formatDate(i.decided_at, lang)}</p>}
        </div>
      ))}
    </section>
  );
}

function TokensCard() {
  const { t } = useI18n();
  const refresh = useRefresh();
  const { data: tokens = [] } = useQuery(tokensAdminQuery);
  const [sym, setSym] = useState(""); const [name, setName] = useState("");
  const patch = async (id: string, p: TablesUpdate<"tokens">) => {
    if (typeof p.contract_address === "string" && !isEvmAddress(p.contract_address)) { toast.error(t("lnContractInvalid")); return; }
    const { error } = await supabase.from("tokens").update(p).eq("id", id);
    if (error) { toast.error(t("genericError")); return; }
    toast.success(t("saved")); refresh(tokensAdminQuery.queryKey);
  };
  const add = async () => {
    const s = sym.trim().toUpperCase();
    if (!isTokenSymbol(s) || !name.trim()) { toast.error(t("lcTokenInvalid")); return; }
    const { error } = await supabase.from("tokens").insert({ symbol: s, name: name.trim(), sort: tokens.length + 1 });
    if (error) { toast.error(t("genericError")); return; }
    setSym(""); setName(""); toast.success(t("saved")); refresh(tokensAdminQuery.queryKey);
  };
  const move = async (i: number, dir: -1 | 1) => {
    const a = tokens[i], b = tokens[i + dir]; if (!a || !b) return;
    const sa = a.sort === b.sort ? i + 1 : a.sort, sb = a.sort === b.sort ? i + 1 + dir : b.sort;
    await Promise.all([supabase.from("tokens").update({ sort: sb }).eq("id", a.id), supabase.from("tokens").update({ sort: sa }).eq("id", b.id)]);
    refresh(tokensAdminQuery.queryKey);
  };
  const del = async (id: string) => {
    if (!confirm(t("lcConfirmDelete"))) return;
    const { error } = await supabase.from("tokens").delete().eq("id", id);
    if (error) { toast.error(t("genericError")); return; }
    refresh(tokensAdminQuery.queryKey);
  };
  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">{t("lcTokens")}</h2>
      <p className="text-sm text-muted-foreground">{t("lcTokensHint")}</p>
      {tokens.map((tk, i) => (
        <div key={tk.id} className="space-y-3 rounded-lg border border-border p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 font-semibold">
              <TokenImage token={tk} featured={i === 0} className="size-10" />
              {tk.symbol} · {tk.name}
              {tk.visible && <Link to="/tokens/$symbol" params={{ symbol: tokenSlug(tk.symbol) }} target="_blank" className="text-primary" aria-label={t("lcOpenPage")}><ExternalLink className="size-4" /></Link>}
            </span>
            <div className="flex items-center gap-2">
              <Button size="icon" variant="ghost" aria-label="up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="size-4" /></Button>
              <Button size="icon" variant="ghost" aria-label="down" disabled={i === tokens.length - 1} onClick={() => move(i, 1)}><ArrowDown className="size-4" /></Button>
              <select className={sel} aria-label={`${t("status")} · ${tk.symbol}`} value={tk.status} onChange={(e) => patch(tk.id, { status: e.target.value })}>
                {TOKEN_STATUSES.map((s) => <option key={s} value={s}>{t(`lcTk_${s}` as DictKey)}</option>)}
              </select>
              <Button size="icon" variant="ghost" aria-label={t("delete")} onClick={() => del(tk.id)}><Trash2 className="size-4" /></Button>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="space-y-1"><Label>{t("lcName")}</Label><Input defaultValue={tk.name} onBlur={(e) => e.target.value.trim() && e.target.value !== tk.name && patch(tk.id, { name: e.target.value.trim() })} /></div>
            <div className="space-y-1"><Label>{t("lcNetwork")}</Label><Input dir="ltr" defaultValue={`${tk.network} / ${tk.standard}`} onBlur={(e) => { const [n, s] = e.target.value.split("/").map((x) => x.trim()); if (n && s && `${n} / ${s}` !== `${tk.network} / ${tk.standard}`) patch(tk.id, { network: n, standard: s }); }} /></div>
            <div className="space-y-1"><Label>{t("lcMaxSupply")}</Label><Input dir="ltr" inputMode="numeric" defaultValue={tk.max_supply ?? ""} onBlur={(e) => { const v = e.target.value.replace(/[,\s]/g, ""); const n = v ? Number(v) : null; if (n !== null && !(n > 0)) { toast.error(t("genericError")); return; } if (n !== tk.max_supply) patch(tk.id, { max_supply: n }); }} /></div>
            <div className="space-y-1"><Label>{t("lcDecimals")}</Label><Input dir="ltr" inputMode="numeric" defaultValue={tk.decimals} onBlur={(e) => { const n = Number(e.target.value); if (Number.isInteger(n) && n >= 0 && n <= 36 && n !== tk.decimals) patch(tk.id, { decimals: n }); }} /></div>
            <div className="space-y-1"><Label htmlFor={`cs-${tk.id}`}>{t("lcContractStatus")}</Label>
              <select id={`cs-${tk.id}`} className={`${sel} w-full`} value={tk.contract_status} onChange={(e) => patch(tk.id, { contract_status: e.target.value })}>
                {CONTRACT_STATUSES.map((c) => <option key={c} value={c}>{t(`tkCs_${c}` as DictKey)}</option>)}
              </select>
            </div>
            <div className="space-y-1"><Label>{t("lcTokenImage")}</Label>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex h-9 cursor-pointer items-center rounded-md border border-input px-3 text-sm">{t("uploadPhoto")}
                  <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; if (f.size > 8_000_000 || !/^image\/(png|jpeg|webp)$/.test(f.type)) { toast.error(t("photoInvalid")); return; } patch(tk.id, { image_url: await toDataUrl(f, 700) }); }} />
                </label>
                {tk.image_url && <Button size="sm" variant="outline" onClick={() => patch(tk.id, { image_url: null })}>{t("reset")}</Button>}
              </div>
            </div>
            <div className="space-y-1 sm:col-span-2"><Label>{t("lnContract")}</Label><Input dir="ltr" defaultValue={tk.contract_address ?? ""} placeholder="0x…" onBlur={(e) => { const v = e.target.value.trim(); if (v !== (tk.contract_address ?? "")) patch(tk.id, { contract_address: v || null, ...(v ? {} : { contract_public: false }) }); }} /></div>
            <div className="space-y-1"><Label>{t("lcDescFa")}</Label><Textarea dir="rtl" defaultValue={tk.description_fa ?? ""} onBlur={(e) => e.target.value !== (tk.description_fa ?? "") && patch(tk.id, { description_fa: e.target.value || null })} /></div>
            <div className="space-y-1"><Label>{t("lcDescEn")}</Label><Textarea dir="ltr" defaultValue={tk.description_en ?? ""} onBlur={(e) => e.target.value !== (tk.description_en ?? "") && patch(tk.id, { description_en: e.target.value || null })} /></div>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2"><Switch checked={tk.visible} onCheckedChange={(v) => patch(tk.id, { visible: v })} />{t("lcVisible")}</label>
            <label className="flex items-center gap-2"><Switch checked={tk.contract_public} disabled={!tk.contract_address} onCheckedChange={(v) => patch(tk.id, { contract_public: v })} />{t("lnContractPublic")}</label>
          </div>
        </div>
      ))}
      <div className="grid gap-2 sm:grid-cols-[8rem_1fr_auto] sm:items-end">
        <div className="space-y-1"><Label htmlFor="new-token-symbol">{t("lcSymbol")}</Label><Input id="new-token-symbol" dir="ltr" value={sym} onChange={(e) => setSym(e.target.value.toUpperCase())} placeholder="NILE" /></div>
        <div className="space-y-1"><Label htmlFor="new-token-name">{t("lcName")}</Label><Input id="new-token-name" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <Button variant="gold" onClick={add}><Plus className="size-4" />{t("lcAddToken")}</Button>
      </div>
    </section>
  );
}

function GeoCard() {
  const { t, lang } = useI18n();
  const refresh = useRefresh();
  const { data: rules = [] } = useQuery(geoRulesQuery);
  const [cc, setCc] = useState(""); const [cont, setCont] = useState<string>("europe"); const [st, setSt] = useState<string>("blocked");
  const add = async () => {
    const code = cc.trim().toUpperCase();
    if (!isCountryCode(code)) { toast.error(t("lcCountryInvalid")); return; }
    const { error } = await supabase.from("geo_rules").upsert({ country_code: code, continent: cont, status: st, sort: rules.length + 1 }, { onConflict: "country_code" });
    if (error) { toast.error(t("genericError")); return; }
    setCc(""); toast.success(t("saved")); refresh(geoRulesQuery.queryKey);
  };
  const patch = async (id: string, p: TablesUpdate<"geo_rules">) => {
    const { error } = await supabase.from("geo_rules").update(p).eq("id", id);
    if (error) {
      toast.error(error.message.includes("GEO_LEGAL_REFERENCE_REQUIRED") ? t("lcGeoNeedRef") : error.message.includes("GEO_SALE_BLOCKED") ? t("lcGeoSaleBlocked") : t("genericError"));
      refresh(geoRulesQuery.queryKey); return;
    }
    toast.success(t("saved")); refresh(geoRulesQuery.queryKey);
  };
  const move = async (i: number, dir: -1 | 1) => {
    const a = rules[i], b = rules[i + dir]; if (!a || !b) return;
    await Promise.all(rules.map((r, k) => {
      const want = k === i ? i + dir + 1 : k === i + dir ? i + 1 : k + 1;
      return r.sort === want ? null : supabase.from("geo_rules").update({ sort: want }).eq("id", r.id);
    }));
    refresh(geoRulesQuery.queryKey);
  };
  const del = async (id: string) => {
    if (!confirm(t("lcConfirmDelete"))) return;
    const { error } = await supabase.from("geo_rules").delete().eq("id", id);
    if (error) { toast.error(t("genericError")); return; }
    refresh(geoRulesQuery.queryKey);
  };
  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">{t("lcGeo")}</h2>
      <p className="text-sm text-muted-foreground">{t("lcGeoHint")}</p>
      {rules.length === 0 && <p className="text-sm text-muted-foreground">{t("lcGeoEmpty")}</p>}
      <ul className="space-y-3">
        {rules.map((r, i) => (
          <li key={r.id} className="space-y-2 rounded-lg border border-border p-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span dir="ltr" className="font-mono font-bold">{r.country_code}</span>
              <span>{countryName(r.country_code, lang)}</span>
              <span className="text-muted-foreground">· {t(`lcCt_${r.continent}` as DictKey)}</span>
              <Badge variant={r.sale_enabled ? "default" : "outline"} className="ms-auto">{r.sale_enabled ? t("lcGeoSaleOn") : t("lcGeoSaleOff")}</Badge>
              <select className={sel} aria-label={`${t("status")} · ${r.country_code}`} value={r.status} onChange={(e) => patch(r.id, { status: e.target.value })}>
                {GEO_STATUSES.map((s) => <option key={s} value={s}>{t(`lcGs_${s}` as DictKey)}</option>)}
              </select>
              <Button size="icon" variant="ghost" aria-label="up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="size-4" /></Button>
              <Button size="icon" variant="ghost" aria-label="down" disabled={i === rules.length - 1} onClick={() => move(i, 1)}><ArrowDown className="size-4" /></Button>
              <Button size="icon" variant="ghost" aria-label={t("delete")} onClick={() => del(r.id)}><Trash2 className="size-4" /></Button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <Input defaultValue={r.note ?? ""} placeholder={t("lcNotes")} onBlur={(e) => e.target.value !== (r.note ?? "") && patch(r.id, { note: e.target.value || null })} />
              <Input defaultValue={r.legal_reference ?? ""} placeholder={t("lcGeoRef")} aria-label={`${t("lcGeoRef")} · ${r.country_code}`} onBlur={(e) => e.target.value !== (r.legal_reference ?? "") && patch(r.id, { legal_reference: e.target.value.trim() || null, ...(e.target.value.trim() ? {} : { legal_approved: false, sale_enabled: false }) })} />
            </div>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2"><Switch checked={r.legal_approved} aria-label={`${t("lcGeoLegal")} · ${r.country_code}`} onCheckedChange={(v) => patch(r.id, v ? { legal_approved: true } : { legal_approved: false, sale_enabled: false })} />{t("lcGeoLegal")}</label>
              <label className="flex items-center gap-2"><Switch checked={r.sale_enabled} aria-label={`${t("lcGeoSale")} · ${r.country_code}`} disabled={!r.sale_enabled && !countrySaleAllowed(r)} onCheckedChange={(v) => patch(r.id, { sale_enabled: v })} />{t("lcGeoSale")}</label>
              {r.legal_approved_at && <span className="text-xs text-muted-foreground">{t("lcDecided")} {formatDate(r.legal_approved_at, lang)}</span>}
            </div>
          </li>
        ))}
      </ul>
      <div className="grid gap-2 sm:grid-cols-[6rem_1fr_1fr_auto] sm:items-end">
        <div className="space-y-1"><Label htmlFor="geo-cc">{t("lcCountry")}</Label><Input id="geo-cc" dir="ltr" maxLength={2} value={cc} onChange={(e) => setCc(e.target.value.toUpperCase())} placeholder="AT" />{isCountryCode(cc) && <p className="text-xs text-muted-foreground">{countryName(cc, lang)}</p>}</div>
        <div className="space-y-1"><Label htmlFor="geo-cont">{t("lcContinent")}</Label><select id="geo-cont" className={`${sel} w-full`} value={cont} onChange={(e) => setCont(e.target.value)}>{CONTINENTS.map((c) => <option key={c} value={c}>{t(`lcCt_${c}` as DictKey)}</option>)}</select></div>
        <div className="space-y-1"><Label htmlFor="geo-st">{t("status")}</Label><select id="geo-st" className={`${sel} w-full`} value={st} onChange={(e) => setSt(e.target.value)}>{GEO_STATUSES.map((s) => <option key={s} value={s}>{t(`lcGs_${s}` as DictKey)}</option>)}</select></div>
        <Button variant="gold" onClick={add}><Plus className="size-4" />{t("lcAddCountry")}</Button>
      </div>
    </section>
  );
}

function AuditCard() {
  const { t, lang } = useI18n();
  const { data = [] } = useQuery(launchAuditQuery);
  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">{t("lcAudit")}</h2>
      {data.length === 0 ? <p className="text-sm text-muted-foreground">{t("lcAuditEmpty")}</p> : (
        <ul className="space-y-1 text-sm">
          {data.map((a) => <li key={a.id} className="flex flex-wrap justify-between gap-2"><span dir="ltr" className="font-mono text-xs">{a.entity}</span><span className="text-muted-foreground">{formatDate(a.created_at, lang)}</span></li>)}
        </ul>
      )}
    </section>
  );
}
