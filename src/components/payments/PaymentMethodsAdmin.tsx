import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { errorText, useI18n } from "@/lib/i18n";
import { providersQuery, pmCard } from "./PaymentManagement";

type Patch = {
  provider_id?: string; visible?: boolean; description_en?: string | null; description_fa?: string | null;
  min_amount_usd?: number | null; max_amount_usd?: number | null; fee_percent?: number; fee_fixed_usd?: number;
  expiry_minutes?: number | null; confirmations_required?: number | null; sort?: number;
  enabled?: boolean; scopes?: string[]; region?: string; kind?: string; name_fa?: string; name_en?: string;
  recipient_card?: string | null; recipient_name?: string | null; bank_details?: string | null; currency?: string;
};
const REGIONS = ["iran", "international", "crypto"] as const;
const SCOPES = ["shop", "invest", "presale"] as const;

/** Per-method payment settings: provider, visibility, limits, fees, expiry, confirmations, allowed categories. */
export function PaymentMethodsAdmin() {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const { data: methods = [] } = useQuery({ queryKey: ["pm-methods"], queryFn: async () => (await supabase.from("payment_methods").select("*").order("sort")).data ?? [] });
  const { data: providers = [] } = useQuery(providersQuery);
  const { data: cats = [] } = useQuery({ queryKey: ["pm-cats"], queryFn: async () => (await supabase.from("categories").select("id,name_en,name_fa").order("sort")).data ?? [] });
  const { data: links = [] } = useQuery({ queryKey: ["pm-method-cats"], queryFn: async () => (await supabase.from("payment_method_categories").select("*")).data ?? [] });
  const [region, setRegion] = useState<(typeof REGIONS)[number]>("iran");
  const refresh = () => { qc.invalidateQueries({ queryKey: ["pm-methods"] }); qc.invalidateQueries({ queryKey: ["adm-methods"] }); qc.invalidateQueries({ queryKey: ["pm-method-cats"] }); };

  const patch = async (id: string, values: Patch) => {
    const { error } = await supabase.from("payment_methods").update(values).eq("id", id);
    if (error) toast.error(errorText(error.message, t)); else { toast.success(t("pmSaved")); refresh(); }
  };
  const add = async () => {
    const kind = region === "iran" ? "card" : region === "international" ? "bank_transfer" : "crypto";
    const { error } = await supabase.from("payment_methods").insert({
      id: `${region}-${Date.now().toString(36)}`, name_fa: t(`kd_${kind}` as "kd_card"), name_en: kind === "card" ? "Card-to-card" : kind === "bank_transfer" ? "Bank transfer" : "Crypto",
      kind, region, enabled: false, currency: region === "iran" ? "IRR" : region === "crypto" ? "CRYPTO" : "USD",
      provider_id: kind === "crypto" ? "crypto_manual" : "manual_receipt", min_kyc_level: 1, sort: 500,
    });
    if (error) toast.error(errorText(error.message, t)); else { toast.success(t("pmAdded")); refresh(); }
  };
  const text = (id: string, label: string, value: string | null, key: keyof Patch, opts: { area?: boolean; ltr?: boolean } = {}) => (
    <div className="space-y-1 sm:col-span-2"><Label htmlFor={`${key}-${id}`} className="text-xs">{label}</Label>
      {opts.area
        ? <Textarea id={`${key}-${id}`} rows={3} dir={opts.ltr ? "ltr" : undefined} defaultValue={value ?? ""} onBlur={(e) => e.target.value.trim() !== (value ?? "") && patch(id, { [key]: e.target.value.trim() || null } as Patch)} />
        : <Input id={`${key}-${id}`} dir={opts.ltr ? "ltr" : undefined} defaultValue={value ?? ""} onBlur={(e) => e.target.value.trim() !== (value ?? "") && patch(id, { [key]: e.target.value.trim() || null } as Patch)} />}
    </div>
  );
  const toggleCat = async (method: string, category: string, on: boolean) => {
    const { error } = on
      ? await supabase.from("payment_method_categories").insert({ method_id: method, category_id: category })
      : await supabase.from("payment_method_categories").delete().eq("method_id", method).eq("category_id", category);
    if (error) toast.error(errorText(error.message, t)); else refresh();
  };
  const optNum = (v: string, min: number, max: number) => {
    if (v.trim() === "") return null;
    const n = Number(v);
    return Number.isFinite(n) && n >= min && n <= max ? n : undefined;
  };
  const field = (id: string, label: string, value: number | null, min: number, max: number, key: keyof Patch, required = false) => (
    <div className="space-y-1"><Label htmlFor={`${key}-${id}`} className="text-xs">{label}</Label>
      <Input id={`${key}-${id}`} type="number" step="any" min={min} max={max} defaultValue={value ?? ""} onBlur={(e) => {
        const n = optNum(e.target.value, min, max);
        if (n === undefined || (required && n === null)) { toast.error(t("genericError")); return; }
        if (n !== (value == null ? null : Number(value))) patch(id, { [key]: n } as Patch);
      }} /></div>
  );

  return (
    <section className={`${pmCard} space-y-4`}>
      <h2 className="font-bold">{t("pmMethods")}</h2>
      <p className="text-xs text-muted-foreground">{t("pmLegacyNote")}</p>
      <div className="flex flex-wrap items-center gap-2" role="tablist">
        {REGIONS.map((r) => <Button key={r} role="tab" aria-selected={region === r} size="sm" variant={region === r ? "default" : "outline"} onClick={() => setRegion(r)}>{t(`rg_${r}`)} ({methods.filter((m) => m.region === r).length})</Button>)}
        <Button size="sm" variant="gold" className="ms-auto" onClick={add}>{t("pmAddMethod")}</Button>
      </div>
      {methods.filter((m) => m.region === region).map((m) => {
        const pr = providers.find((p) => p.id === m.provider_id);
        return (
          <details key={m.id} className="rounded-lg border border-border p-3">
            <summary className="flex cursor-pointer flex-wrap items-center gap-2 text-sm">
              <b>{lang === "fa" ? m.name_fa : m.name_en}</b>
              <Badge variant="outline">{pr ? (lang === "fa" ? pr.name_fa : pr.name_en) : "—"}</Badge>
              {m.network && <Badge variant="secondary" >{m.asset} · {m.network}</Badge>}
              <Badge variant={m.enabled ? "default" : "secondary"}>{m.enabled ? t("enabled") : t("pmDisabled")}</Badge>
            </summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="flex items-center gap-2 text-sm"><Switch checked={m.enabled} onCheckedChange={(v) => patch(m.id, { enabled: v })} />{t("enabled")}</label>
              <div className="space-y-1"><Label className="text-xs">{t("pmKind")}</Label>
                <select className="w-full rounded-md border border-input bg-background p-2 text-sm" value={m.kind} onChange={(e) => patch(m.id, { kind: e.target.value, ...(e.target.value === "card" || e.target.value === "bank_transfer" ? { provider_id: "manual_receipt" } : {}) })}>
                  {["card", "bank_transfer", "gateway", "crypto"].map((k) => <option key={k} value={k}>{t(`kd_${k}` as "kd_card")}</option>)}
                </select></div>
              <div className="space-y-1"><Label className="text-xs">{t("rg_iran").split(" ")[0]} / {t("rg_international")} / {t("rg_crypto")}</Label>
                <select className="w-full rounded-md border border-input bg-background p-2 text-sm" value={m.region} onChange={(e) => patch(m.id, { region: e.target.value })}>
                  {REGIONS.map((r) => <option key={r} value={r}>{t(`rg_${r}`)}</option>)}
                </select></div>
              <div className="space-y-1 sm:col-span-2"><p className="text-xs font-semibold">{t("pmUsedFor")}</p>
                <div className="flex flex-wrap gap-3">{SCOPES.map((sc) => (
                  <label key={sc} className="flex items-center gap-1 text-xs"><input type="checkbox" className="accent-primary" checked={m.scopes.includes(sc)}
                    onChange={(e) => patch(m.id, { scopes: e.target.checked ? [...new Set([...m.scopes, sc])] : m.scopes.filter((x) => x !== sc) })} />{t(`sc_${sc}`)}</label>
                ))}</div></div>
              {text(m.id, t("pmNameFa"), m.name_fa, "name_fa")}
              {text(m.id, t("pmNameEn"), m.name_en, "name_en")}
              {m.kind === "card" && text(m.id, t("pmCardNo"), m.recipient_card, "recipient_card", { ltr: true })}
              {m.kind === "card" && text(m.id, t("pmHolder"), m.recipient_name, "recipient_name")}
              {m.kind === "bank_transfer" && text(m.id, t("pmBankDetails"), m.bank_details, "bank_details", { area: true, ltr: true })}
              {m.kind === "gateway" && <p className="text-xs text-muted-foreground sm:col-span-2">{t("pmGatewayNote")}</p>}
              <div className="space-y-1"><Label className="text-xs">{t("pmProvider")}</Label>
                <select className="w-full rounded-md border border-input bg-background p-2 text-sm" value={m.provider_id ?? ""} onChange={(e) => patch(m.id, { provider_id: e.target.value })}>
                  {providers.map((p) => <option key={p.id} value={p.id}>{lang === "fa" ? p.name_fa : p.name_en}</option>)}
                </select></div>
              <label className="flex items-center gap-2 self-end text-sm"><Switch checked={m.visible} onCheckedChange={(v) => patch(m.id, { visible: v })} />{t("pmVisible")}</label>
              {field(m.id, t("pmMinUsd"), m.min_amount_usd, 0, 10_000_000, "min_amount_usd")}
              {field(m.id, t("pmMaxUsd"), m.max_amount_usd, 0.01, 10_000_000, "max_amount_usd")}
              {field(m.id, t("pmFeePct"), m.fee_percent, 0, 20, "fee_percent", true)}
              {field(m.id, t("pmFeeFixed"), m.fee_fixed_usd, 0, 1000, "fee_fixed_usd", true)}
              {field(m.id, t("pmExpiryMin"), m.expiry_minutes, 5, 10080, "expiry_minutes")}
              {m.kind === "crypto" && field(m.id, t("pmConf"), m.confirmations_required, 0, 1000, "confirmations_required")}
              {field(m.id, t("pmSort"), m.sort, 0, 10000, "sort", true)}
              <div className="space-y-1 sm:col-span-2"><Label className="text-xs">{t("pmDescEn")}</Label><Textarea rows={2} defaultValue={m.description_en ?? ""} onBlur={(e) => e.target.value !== (m.description_en ?? "") && patch(m.id, { description_en: e.target.value.trim() || null })} /></div>
              <div className="space-y-1 sm:col-span-2"><Label className="text-xs">{t("pmDescFa")}</Label><Textarea rows={2} defaultValue={m.description_fa ?? ""} onBlur={(e) => e.target.value !== (m.description_fa ?? "") && patch(m.id, { description_fa: e.target.value.trim() || null })} /></div>
              <div className="space-y-1 sm:col-span-2"><p className="text-xs font-semibold">{t("pmCategories")}</p>
                <div className="flex flex-wrap gap-3">
                  {cats.map((c) => {
                    const on = links.some((l) => l.method_id === m.id && l.category_id === c.id);
                    return <label key={c.id} className="flex items-center gap-1 text-xs"><input type="checkbox" className="accent-primary" checked={on} onChange={(e) => toggleCat(m.id, c.id, e.target.checked)} />{lang === "fa" ? c.name_fa : c.name_en}</label>;
                  })}
                </div></div>
            </div>
          </details>
        );
      })}
    </section>
  );
}
