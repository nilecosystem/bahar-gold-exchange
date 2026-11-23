import { useQuery } from "@tanstack/react-query";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatDate, useI18n } from "@/lib/i18n";
import { approvalsQuery, presaleSettingsQuery, profilesMapQuery } from "@/lib/presale";
import { ConfirmAction, StatusBadge, card, noteArg, usePresaleRun } from "./shared";

export function ApprovalsAdmin() {
  const { t, lang } = useI18n();
  const run = usePresaleRun();
  const { data: rows = [] } = useQuery(approvalsQuery);
  const { data: users } = useQuery(profilesMapQuery);
  const { data: settings } = useQuery(presaleSettingsQuery);
  const who = (id: string | null) => (id && users?.get(id)?.email) || "—";
  const decide = (id: string, approve: boolean) => (note: string) => run(() => supabase.rpc("presale_decide_approval", { _id: id, _approve: approve, ...noteArg(note) }));
  const pending = rows.filter((r) => r.decision === "pending"), done = rows.filter((r) => r.decision !== "pending");
  const label = (r: (typeof rows)[number]) => {
    const c = r.presale_campaigns, p = r.presale_phases;
    const title = lang === "fa" ? c?.title_fa || c?.title_en : c?.title_en;
    return `${c?.tokens?.symbol ?? ""} · ${title ?? ""}${p ? ` · #${p.phase_no} ${lang === "fa" ? p.name_fa || p.name_en : p.name_en}` : ""}`;
  };
  return (
    <div className="space-y-4">
      <section className={card}>
        <h2 className="text-lg font-semibold">{t("slPendingApprovals")}</h2>
        <p className="text-xs text-muted-foreground">{settings?.require_distinct_approver ? t("slDistinctOn") : t("slDistinctOff")}</p>
        {pending.length === 0 && <p className="text-sm text-muted-foreground">{t("slNoPending")}</p>}
        <ul className="space-y-2">
          {pending.map((r) => (
            <li key={r.id} className="space-y-2 rounded-lg border border-border p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{label(r)}</span>
                <span className="rounded bg-muted px-1.5 text-xs">{t(r.target_type === "phase" ? "slPhase" : "slCampaign")}</span>
                {r.presale_campaigns?.sandbox && <span className="rounded bg-muted px-1.5 text-xs">{t("slSandbox")}</span>}
                <span className="ms-auto text-xs text-muted-foreground">{who(r.requested_by)} · {formatDate(r.requested_at, lang)}</span>
              </div>
              {r.request_note && <p className="text-muted-foreground">{r.request_note}</p>}
              <div className="flex gap-2">
                <ConfirmAction withNote title={t("slApprove")} description={t("slApproveHint")} onConfirm={decide(r.id, true)} trigger={<Button size="sm" variant="gold"><Check />{t("slApprove")}</Button>} />
                <ConfirmAction requireNote destructive title={t("slReject")} description={t("slRejectHint")} onConfirm={decide(r.id, false)} trigger={<Button size="sm" variant="outline"><X />{t("slReject")}</Button>} />
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className={card}>
        <h2 className="text-lg font-semibold">{t("slApprovalHistory")}</h2>
        {done.length === 0 && <p className="text-sm text-muted-foreground">{t("lcAuditEmpty")}</p>}
        <ul className="divide-y divide-border text-sm">
          {done.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-2 py-2">
              <StatusBadge status={r.decision} prefix="slDec_" />
              <span>{label(r)}</span>
              <span className="ms-auto text-xs text-muted-foreground">{t("slRequestedBy")} {who(r.requested_by)} · {t("slDecidedBy")} {who(r.decided_by)}{r.decided_at ? ` · ${formatDate(r.decided_at, lang)}` : ""}</span>
              {r.decision_note && <p className="w-full text-xs text-muted-foreground">{r.decision_note}</p>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
