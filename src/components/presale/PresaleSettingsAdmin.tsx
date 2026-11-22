import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { launchBlockers, complianceQuery, launchControlsQuery } from "@/lib/launch";
import { presaleSettingsQuery } from "@/lib/presale";
import { ConfirmAction, Field, card, usePresaleRun } from "./shared";

export function PresaleSettingsAdmin() {
  const { t } = useI18n();
  const run = usePresaleRun();
  const { data: s } = useQuery(presaleSettingsQuery);
  const { data: lc } = useQuery(launchControlsQuery);
  const { data: items = [] } = useQuery(complianceQuery);
  if (!s) return null;
  const blockers = launchBlockers(items).length;
  return (
    <div className="space-y-4">
      <section className={card}>
        <h2 className="text-lg font-semibold">{t("slSettings")}</h2>
        <div className="flex items-center justify-between gap-3 text-sm">
          <span>{t("slDistinctApprover")}<span className="block text-xs text-muted-foreground">{t("slDistinctApproverHint")}</span></span>
          <ConfirmAction title={t("slDistinctApprover")} description={t("slConfirmHint")} onConfirm={() => run(() => supabase.from("presale_settings").update({ require_distinct_approver: !s.require_distinct_approver }).eq("id", 1))}
            trigger={<Switch checked={s.require_distinct_approver} aria-label={t("slDistinctApprover")} />} />
        </div>
        <Field label={t("slOrderExpiry")} htmlFor="ps-exp" hint={t("slOrderExpiryHint")}>
          <Input id="ps-exp" dir="ltr" inputMode="numeric" className="max-w-32" defaultValue={s.order_expiry_hours} onBlur={(e) => {
            const n = Number(e.target.value);
            if (!Number.isInteger(n) || n < 1 || n > 720) { toast.error(t("slInvalidExpiry")); return; }
            if (n !== s.order_expiry_hours) void run(() => supabase.from("presale_settings").update({ order_expiry_hours: n }).eq("id", 1));
          }} />
        </Field>
      </section>
      <section className={card}>
        <h2 className="text-lg font-semibold">{t("slGates")}</h2>
        <ul className="space-y-1 text-sm">
          <li>{t("lcSales")}: <b>{lc?.presale_sales_enabled ? t("slOn") : t("slOff")}</b></li>
          <li>{t("lcDistribution")}: <b>{lc?.token_distribution_enabled ? t("slOn") : t("slOff")}</b></li>
          <li>{t("lcBlockedBy")} {blockers}</li>
        </ul>
        <p className="text-xs text-muted-foreground">{t("slGatesHint")}</p>
      </section>
    </div>
  );
}
