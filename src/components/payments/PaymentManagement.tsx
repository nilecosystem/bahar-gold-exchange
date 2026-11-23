import { useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { CommerceSettingsAdmin } from "@/components/CommerceSettingsAdmin";
import { InvestmentPaymentsAdmin } from "@/components/InvestmentPaymentsAdmin";
import { supabase } from "@/integrations/supabase/client";
import { errorText, useI18n } from "@/lib/i18n";
import { adminProviderHealth } from "@/lib/payments.functions";
import { isPaypalSecretName } from "@/lib/payments/rules";
import { PaymentMethodsAdmin } from "./PaymentMethodsAdmin";
import { PaymentNetworksAdmin, PaymentAssetsAdmin } from "./PaymentNetworksAdmin";
import { PaymentLogsAdmin, PaymentTransactionsAdmin } from "./PaymentRecordsAdmin";

export const pmCard = "rounded-xl border border-border bg-card/90 p-4 backdrop-blur";

export const settingsQuery = { queryKey: ["pm-settings"], queryFn: async () => (await supabase.from("payment_settings").select("*").eq("id", 1).maybeSingle()).data };
export const providersQuery = { queryKey: ["pm-providers"], queryFn: async () => (await supabase.from("payment_providers").select("*").order("sort")).data ?? [] };

/** Admin Payment Management: one place for providers, methods, crypto networks, transactions, logs and settings. */
export function PaymentManagement({ legacyMethods }: { legacyMethods: ReactNode }) {
  const { t } = useI18n();
  return (
    <Tabs defaultValue="dash" className="mt-4">
      <TabsList className="flex h-auto flex-wrap">
        <TabsTrigger value="dash">{t("pmDash")}</TabsTrigger>
        <TabsTrigger value="providers">{t("pmProviders")}</TabsTrigger>
        <TabsTrigger value="methods">{t("pmMethods")}</TabsTrigger>
        <TabsTrigger value="crypto">{t("pmCrypto")}</TabsTrigger>
        <TabsTrigger value="networks">{t("pmNetworks")}</TabsTrigger>
        <TabsTrigger value="tx">{t("pmTx")}</TabsTrigger>
        <TabsTrigger value="logs">{t("pmLogs")}</TabsTrigger>
        <TabsTrigger value="settings">{t("pmSettings")}</TabsTrigger>
      </TabsList>
      <TabsContent value="dash"><PaymentDashboard /></TabsContent>
      <TabsContent value="providers"><ProvidersAdmin /></TabsContent>
      <TabsContent value="methods"><div className="space-y-6"><PaymentMethodsAdmin />{legacyMethods}</div></TabsContent>
      <TabsContent value="crypto"><PaymentAssetsAdmin /></TabsContent>
      <TabsContent value="networks"><PaymentNetworksAdmin /></TabsContent>
      <TabsContent value="tx"><PaymentTransactionsAdmin /></TabsContent>
      <TabsContent value="logs"><PaymentLogsAdmin /></TabsContent>
      <TabsContent value="settings"><div className="space-y-6"><PaymentSettingsAdmin /><CommerceSettingsAdmin /><InvestmentPaymentsAdmin /></div></TabsContent>
    </Tabs>
  );
}

function PaymentDashboard() {
  const { t, lang } = useI18n();
  const { data: settings } = useQuery(settingsQuery);
  const { data: providers = [] } = useQuery(providersQuery);
  const { data: rows = [] } = useQuery({
    queryKey: ["pm-dash"],
    queryFn: async () => (await supabase.from("payments").select("status,total_usd,completed_at,mode").order("created_at", { ascending: false }).limit(1000)).data ?? [],
  });
  const today = new Date().toISOString().slice(0, 10);
  const live = rows.filter((r) => r.mode === "live");
  const stat = (k: Parameters<typeof t>[0], v: string | number) => (
    <div className={pmCard}><p className="text-xs text-muted-foreground">{t(k)}</p><p className="tabular mt-1 text-2xl font-bold">{v}</p></div>
  );
  return (
    <div className="mt-4 space-y-4">
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stat("pmOpen", rows.filter((r) => ["created", "pending", "awaiting_payment"].includes(r.status)).length)}
        {stat("pmNeedsReview", rows.filter((r) => r.status === "processing").length)}
        {stat("pmToday", live.filter((r) => r.status === "completed" && r.completed_at?.startsWith(today)).length)}
        {stat("pmVolume", `$${live.filter((r) => r.status === "completed").reduce((a, r) => a + Number(r.total_usd), 0).toFixed(2)}`)}
        {stat("pmFailedCount", rows.filter((r) => r.status === "failed" || r.status === "expired").length)}
      </div>
      <section className={`${pmCard} space-y-2 text-sm`}>
        <h2 className="font-bold">{t("pmReadiness")}</h2>
        <p>{t("pmLiveAllowed")}: <Badge variant={settings?.live_payments_allowed ? "default" : "secondary"}>{settings?.live_payments_allowed ? t("modeLivePay") : t("modeSandbox")}</Badge></p>
        {providers.filter((p) => p.adapter !== "none").map((p) => (
          <p key={p.id}>{lang === "fa" ? p.name_fa : p.name_en}: <Badge variant={p.enabled ? "default" : "secondary"}>{p.enabled ? t("enabled") : t("pmDisabled")}</Badge>{" "}
            <Badge variant="outline">{p.mode === "live" ? t("modeLivePay") : t("modeSandbox")}</Badge></p>
        ))}
      </section>
    </div>
  );
}

function ProvidersAdmin() {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const { data: providers = [] } = useQuery(providersQuery);
  const health = useServerFn(adminProviderHealth);
  const { data: h, refetch } = useQuery({ queryKey: ["pm-health"], queryFn: () => health({ data: {} }) });
  const [testing, setTesting] = useState(false);
  const refresh = () => qc.invalidateQueries({ queryKey: ["pm-providers"] });

  const patch = async (id: string, values: { enabled?: boolean; mode?: "sandbox" | "live"; config?: Record<string, string | null> }) => {
    if (values.mode === "live" && !window.confirm(t("pmLiveConfirm"))) return;
    const { error } = await supabase.from("payment_providers").update(values).eq("id", id);
    if (error) toast.error(errorText(error.message, t)); else { toast.success(t("pmSaved")); refresh(); refetch(); }
  };
  const test = async () => {
    setTesting(true);
    try { const r = await health({ data: { test: true } }); qc.setQueryData(["pm-health"], r); toast[r.paypal.sandboxTest?.ok ? "success" : "error"](r.paypal.sandboxTest?.ok ? t("pmTestOk") : t("pmTestFail")); }
    catch (e) { toast.error(errorText((e as Error).message, t)); }
    finally { setTesting(false); }
  };
  const webhookUrl = typeof window === "undefined" ? "" : `${window.location.origin}/api/public/pay/paypal-webhook`;
  const flag = (ok: boolean | undefined) => <Badge variant={ok ? "default" : "secondary"}>{ok ? t("pmPresent") : t("pmMissing")}</Badge>;

  return (
    <div className="mt-4 space-y-4">
      {providers.map((p) => {
        const cfg = (p.config ?? {}) as Record<string, string | null>;
        return (
          <section key={p.id} className={`${pmCard} space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><h2 className="font-bold">{lang === "fa" ? p.name_fa : p.name_en}</h2>
                <p className="text-xs text-muted-foreground">{lang === "fa" ? p.description_fa : p.description_en}</p></div>
              {p.adapter === "none" ? <Badge variant="outline">{t("pmNotIntegrated")}</Badge> : (
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <label className="flex items-center gap-2"><Switch checked={p.enabled} onCheckedChange={(v) => patch(p.id, { enabled: v })} />{t("enabled")}</label>
                  <Badge variant={p.mode === "live" ? "default" : "secondary"}>{p.mode === "live" ? t("modeLivePay") : t("modeSandbox")}</Badge>
                  <Button size="sm" variant="outline" onClick={() => patch(p.id, { mode: p.mode === "live" ? "sandbox" : "live" })}>{p.mode === "live" ? t("pmGoSandbox") : t("pmGoLive")}</Button>
                </div>
              )}
            </div>
            {p.adapter === "paypal" && (
              <div className="space-y-3 text-sm">
                <p className="font-semibold">{t("pmConnStatus")}</p>
                <div className="flex flex-wrap gap-3 text-xs">
                  <span>{t("pmKeySandbox")}: {flag(h?.paypal.sandboxKey)}</span>
                  <span>{t("pmKeyLive")}: {flag(h?.paypal.liveKey)}</span>
                  <span>{t("pmWebhook")} ({t("modeSandbox")}): {flag(h?.paypal.webhookSandbox)}</span>
                  <span>{t("pmWebhook")} ({t("modeLivePay")}): {flag(h?.paypal.webhookLive)}</span>
                </div>
                <Button size="sm" variant="outline" disabled={testing || !h?.paypal.sandboxKey} onClick={test}>{t("pmTestConn")}</Button>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(["sandbox_secret_env", "live_secret_env"] as const).map((k) => (
                    <div key={k} className="space-y-1"><Label>{k === "live_secret_env" ? t("pmKeyLive") : t("pmKeySandbox")} — {t("pmSecretName")}</Label>
                      <Input dir="ltr" defaultValue={cfg[k] ?? ""} placeholder="PAYPAL_API_KEY" onBlur={(e) => {
                        const v = e.target.value.trim();
                        if (v === (cfg[k] ?? "")) return;
                        if (v && !isPaypalSecretName(v)) { toast.error(t("genericError")); return; }
                        patch(p.id, { config: { ...cfg, [k]: v || null } });
                      }} /></div>
                  ))}
                  {(["webhook_id_sandbox", "webhook_id_live"] as const).map((k) => (
                    <div key={k} className="space-y-1"><Label>{t("pmWebhook")} ({k.endsWith("live") ? t("modeLivePay") : t("modeSandbox")})</Label>
                      <Input dir="ltr" defaultValue={cfg[k] ?? ""} onBlur={(e) => {
                        const v = e.target.value.trim();
                        if (v === (cfg[k] ?? "")) return;
                        if (v && !/^[A-Z0-9]{8,40}$/.test(v)) { toast.error(t("genericError")); return; }
                        patch(p.id, { config: { ...cfg, [k]: v || null } });
                      }} /></div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">{t("pmWebhookUrl")}: <span className="break-all font-mono" dir="ltr">{webhookUrl}</span></p>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

function PaymentSettingsAdmin() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data: s } = useQuery(settingsQuery);
  if (!s) return null;
  const save = async (patch: { live_payments_allowed?: boolean; default_expiry_minutes?: number; max_payments_per_hour?: number; customer_note_en?: string | null; customer_note_fa?: string | null }) => {
    if (patch.live_payments_allowed && !window.confirm(t("pmLiveConfirm"))) return;
    const { error } = await supabase.from("payment_settings").update(patch).eq("id", 1);
    if (error) toast.error(errorText(error.message, t)); else { toast.success(t("pmSaved")); qc.invalidateQueries({ queryKey: ["pm-settings"] }); qc.invalidateQueries({ queryKey: ["pm-providers"] }); }
  };
  const num = (v: string, min: number, max: number) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n >= min && n <= max ? n : null; };
  return (
    <section className={`${pmCard} space-y-3`}>
      <h2 className="font-bold">{t("pmSettings")}</h2>
      <label className="flex items-center gap-2 text-sm"><Switch checked={s.live_payments_allowed} onCheckedChange={(v) => save({ live_payments_allowed: v })} />{t("pmLiveAllowed")}</label>
      <p className="text-xs text-muted-foreground">{t("pmLiveAllowedHelp")}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="space-y-1"><Label>{t("pmExpiry")}</Label><Input type="number" min={5} max={10080} defaultValue={s.default_expiry_minutes} onBlur={(e) => { const n = num(e.target.value, 5, 10080); if (n && n !== s.default_expiry_minutes) save({ default_expiry_minutes: n }); }} /></div>
        <div className="space-y-1"><Label>{t("pmRate")}</Label><Input type="number" min={1} max={100} defaultValue={s.max_payments_per_hour} onBlur={(e) => { const n = num(e.target.value, 1, 100); if (n && n !== s.max_payments_per_hour) save({ max_payments_per_hour: n }); }} /></div>
        <div className="space-y-1"><Label>{t("pmCustomerNote")} (EN)</Label><Textarea rows={2} defaultValue={s.customer_note_en ?? ""} onBlur={(e) => e.target.value !== (s.customer_note_en ?? "") && save({ customer_note_en: e.target.value.trim() || null })} /></div>
        <div className="space-y-1"><Label>{t("pmCustomerNote")} (FA)</Label><Textarea rows={2} defaultValue={s.customer_note_fa ?? ""} onBlur={(e) => e.target.value !== (s.customer_note_fa ?? "") && save({ customer_note_fa: e.target.value.trim() || null })} /></div>
      </div>
    </section>
  );
}
