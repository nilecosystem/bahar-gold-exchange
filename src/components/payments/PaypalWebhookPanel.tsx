import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { errorText, useI18n } from "@/lib/i18n";
import { adminPaypalWebhookActivate, adminPaypalWebhookRemove, adminPaypalWebhooks } from "@/lib/payments.functions";

/** Activate, repair and remove PayPal webhooks for the approved site addresses, per mode. */
export function PaypalWebhookPanel({ mode }: { mode: "sandbox" | "live" }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const list = useServerFn(adminPaypalWebhooks);
  const activate = useServerFn(adminPaypalWebhookActivate);
  const remove = useServerFn(adminPaypalWebhookRemove);
  const key = ["pm-paypal-webhooks", mode];
  const { data, isLoading, error } = useQuery({ queryKey: key, queryFn: () => list({ data: { mode } }) });
  const [busy, setBusy] = useState<string | null>(null);
  const done = () => { qc.invalidateQueries({ queryKey: key }); qc.invalidateQueries({ queryKey: ["pm-health"] }); qc.invalidateQueries({ queryKey: ["pm-providers"] }); };

  const run = async (id: string, fn: () => Promise<unknown>, ok: Parameters<typeof t>[0]) => {
    setBusy(id);
    try { await fn(); toast.success(t(ok)); done(); }
    catch (e) { toast.error(errorText((e as Error).message, t)); }
    finally { setBusy(null); }
  };

  return (
    <div className="space-y-2 rounded-lg border border-border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">{t("whTitle")} — {mode === "live" ? t("modeLivePay") : t("modeSandbox")}</p>
        <Button size="sm" variant="ghost" onClick={done}>{t("whRefresh")}</Button>
      </div>
      <p className="text-xs text-muted-foreground">{t("whHelp")}</p>
      {isLoading && <p className="text-xs text-muted-foreground">…</p>}
      {error && <p className="text-xs text-destructive">{errorText((error as Error).message, t)}</p>}
      {data && !data.connected && <p className="text-xs text-destructive">{mode === "live" ? t("whNoLive") : t("provider_not_configured")}</p>}
      {data?.connected && (
        <ul className="space-y-2">
          {data.targets.map((url) => {
            const hook = data.hooks.find((h) => h.url === url);
            const active = !!hook && hook.saved && hook.missingEvents.length === 0;
            const origin = new URL(url).origin;
            return (
              <li key={url} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="break-all font-mono" dir="ltr">{url}</span>
                <span className="flex flex-wrap items-center gap-2">
                  <Badge variant={active ? "default" : "secondary"}>{active ? t("whActive") : hook ? t("whNeedsRepair") : t("whInactive")}</Badge>
                  {!active && <Button size="sm" variant="gold" disabled={busy !== null} onClick={() => run(url, () => activate({ data: { mode, origin } }), "whActivated")}>{hook ? t("whRepair") : t("whActivate")}</Button>}
                  {hook && <Button size="sm" variant="outline" disabled={busy !== null} onClick={() => window.confirm(t("whRemoveConfirm")) && run(url, () => remove({ data: { mode, id: hook.id } }), "whRemoved")}>{t("whRemove")}</Button>}
                </span>
              </li>
            );
          })}
          {data.hooks.filter((h) => !data.targets.includes(h.url)).map((h) => (
            <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="break-all font-mono" dir="ltr">{h.url}</span>
              <span className="flex items-center gap-2"><Badge variant="outline">{t("whOther")}</Badge>
                <Button size="sm" variant="outline" disabled={busy !== null} onClick={() => window.confirm(t("whRemoveConfirm")) && run(h.id, () => remove({ data: { mode, id: h.id } }), "whRemoved")}>{t("whRemove")}</Button></span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
