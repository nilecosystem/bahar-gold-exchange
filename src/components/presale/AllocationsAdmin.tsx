import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronUp, Download, FlaskConical, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { formatDate, useI18n, type DictKey } from "@/lib/i18n";
import { launchControlsQuery } from "@/lib/launch";
import { allocationsAdminQuery, downloadCsv, formatAmount, profilesMapQuery } from "@/lib/presale";
import { ConfirmAction, Field, StatusBadge, card, sel, usePresaleRun } from "./shared";

const ALLOC_STATUSES = ["pending_approval", "approved", "on_hold", "scheduled", "partially_distributed", "distributed", "cancelled"] as const;
type AllocRow = Awaited<ReturnType<typeof allocationsAdminQuery.queryFn>>[number];

export function AllocationsAdmin() {
  const { t, lang } = useI18n();
  const { data: rows = [] } = useQuery(allocationsAdminQuery);
  const { data: users } = useQuery(profilesMapQuery);
  const [st, setSt] = useState("all"); const [q, setQ] = useState(""); const [open, setOpen] = useState<string | null>(null);
  const email = (id: string) => users?.get(id)?.email ?? id.slice(0, 8);
  const list = useMemo(() => rows.filter((a) => (st === "all" || a.status === st) &&
    (!q.trim() || [email(a.user_id), a.tokens?.symbol, String(a.presale_orders?.order_no ?? "")].some((v) => v?.toLowerCase().includes(q.trim().toLowerCase())))), [rows, st, q, users]);
  const exportCsv = () => downloadCsv(`allocations-${new Date().toISOString().slice(0, 10)}.csv`, list.map((a) => ({
    allocation_id: a.id, order_no: a.presale_orders?.order_no, user_id: a.user_id, email: email(a.user_id), token: a.tokens?.symbol, campaign: a.presale_campaigns?.title_en,
    phase_no: a.presale_phases?.phase_no, token_qty: a.token_qty, status: a.status, vesting: a.vesting_schedules?.name_en, sandbox: a.sandbox, approved_at: a.approved_at, created_at: a.created_at,
  })));
  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">{t("slAllocations")}</h2>
      <p className="flex gap-2 text-xs text-muted-foreground"><Lock className="mt-0.5 size-3.5 shrink-0" />{t("slAllocIntro")}</p>
      <div className="flex flex-wrap items-end gap-2">
        <Field label={t("search")} htmlFor="al-q" className="min-w-48 flex-1"><Input id="al-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("slSearchOrders")} /></Field>
        <Field label={t("status")} htmlFor="al-st"><select id="al-st" className={sel} value={st} onChange={(e) => setSt(e.target.value)}><option value="all">{t("slAll")}</option>{ALLOC_STATUSES.map((s) => <option key={s} value={s}>{t(`slAs_${s}` as DictKey)}</option>)}</select></Field>
        <Button variant="outline" onClick={exportCsv} disabled={!list.length}><Download />{t("slExport")}</Button>
      </div>
      {list.length === 0 && <p className="text-sm text-muted-foreground">{t("slNoAllocations")}</p>}
      <ul className="space-y-2">
        {list.map((a) => (
          <li key={a.id} className="rounded-lg border border-border text-sm">
            <button type="button" className="flex w-full flex-wrap items-center gap-2 p-3 text-start" onClick={() => setOpen(open === a.id ? null : a.id)} aria-expanded={open === a.id}>
              {open === a.id ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
              <span className="font-mono" dir="ltr">#{a.presale_orders?.order_no}</span>
              <span dir="ltr" className="font-semibold">{formatAmount(a.token_qty, lang)} {a.tokens?.symbol}</span>
              <span className="truncate text-muted-foreground">{email(a.user_id)}</span>
              {a.sandbox && <Badge variant="secondary"><FlaskConical className="size-3" />{t("slSandbox")}</Badge>}
              <span className="ms-auto"><StatusBadge status={a.status} prefix="slAs_" /></span>
            </button>
            {open === a.id && <AllocationDetail a={a} />}
          </li>
        ))}
      </ul>
    </section>
  );
}

function AllocationDetail({ a }: { a: AllocRow }) {
  const { t, lang } = useI18n();
  const run = usePresaleRun();
  const { data: lc } = useQuery(launchControlsQuery);
  const [tx, setTx] = useState<Record<string, string>>({});
  const schedules = [...(a.presale_distribution_schedules ?? [])].sort((x, y) => x.seq - y.seq);
  const deployed = a.tokens?.contract_status === "deployed" || a.tokens?.contract_status === "verified";
  const blocker = a.sandbox ? t("slErr_SANDBOX_NO_DISTRIBUTION") : !lc?.token_distribution_enabled ? t("slErr_DISTRIBUTION_DISABLED") : !deployed || !a.tokens?.network ? t("slErr_TOKEN_NOT_DEPLOYED") : null;
  const setSched = (id: string, status: string) => () => run(() => supabase.rpc("presale_set_schedule_status", { _id: id, _status: status }));
  return (
    <div className="space-y-3 border-t border-border p-3">
      <p className="text-xs text-muted-foreground">
        {lang === "fa" ? a.presale_campaigns?.title_fa || a.presale_campaigns?.title_en : a.presale_campaigns?.title_en} · #{a.presale_phases?.phase_no} ·{" "}
        {t("slVestingSchedule")}: {a.vesting_schedules ? (lang === "fa" ? a.vesting_schedules.name_fa || a.vesting_schedules.name_en : a.vesting_schedules.name_en) : t("slNoVesting")}
        {a.approved_at && ` · ${t("slApprovedAt")} ${formatDate(a.approved_at, lang)}`}
      </p>
      {a.note && <p className="text-xs">{a.note}</p>}
      <div className="flex flex-wrap gap-2">
        {(a.status === "pending_approval" || a.status === "on_hold") && (
          <ConfirmAction withNote title={t("slApproveAllocation")} description={t("slApproveAllocationHint")} onConfirm={(n) => run(() => supabase.rpc("presale_decide_allocation", { _id: a.id, _approve: true, _note: n || undefined }))}
            trigger={<Button size="sm" variant="gold">{t("slApproveAllocation")}</Button>} />
        )}
        {a.status === "pending_approval" && (
          <ConfirmAction requireNote title={t("slHoldAllocation")} onConfirm={(n) => run(() => supabase.rpc("presale_decide_allocation", { _id: a.id, _approve: false, _note: n }))}
            trigger={<Button size="sm" variant="outline">{t("slHoldAllocation")}</Button>} />
        )}
        {a.status === "approved" && schedules.length === 0 && (
          <ConfirmAction title={t("slGenerateSchedule")} description={t("slGenerateScheduleHint")} onConfirm={() => run(() => supabase.rpc("presale_generate_schedule", { _allocation: a.id }))}
            trigger={<Button size="sm" variant="outline">{t("slGenerateSchedule")}</Button>} />
        )}
      </div>
      {schedules.length > 0 && (
        <div className="space-y-2">
          <h4 className="font-semibold">{t("slDistributionSchedule")}</h4>
          <p className="text-xs text-muted-foreground">{t("slTgeHint")}</p>
          <ul className="space-y-2">
            {schedules.map((s) => {
              const rec = Array.isArray(s.presale_distribution_records) ? s.presale_distribution_records[0] : s.presale_distribution_records;
              return (
                <li key={s.id} className="space-y-2 rounded border border-border p-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono">#{s.seq}</span>
                    <span>{t("slTgePlus").replace("{d}", String(s.offset_days))}</span>
                    <span dir="ltr" className="font-semibold">{formatAmount(s.token_qty, lang, 18)} {a.tokens?.symbol}</span>
                    <StatusBadge status={s.status} prefix="slDs_" />
                    <span className="ms-auto flex flex-wrap gap-1">
                      {s.status === "scheduled" && <ConfirmAction title={t("slApproveTranche")} onConfirm={setSched(s.id, "approved")} trigger={<Button size="sm" variant="outline">{t("slApprove")}</Button>} />}
                      {(s.status === "scheduled" || s.status === "approved") && <ConfirmAction title={t("slHold")} onConfirm={setSched(s.id, "on_hold")} trigger={<Button size="sm" variant="ghost">{t("slHold")}</Button>} />}
                      {s.status === "on_hold" && <ConfirmAction title={t("slResume")} onConfirm={setSched(s.id, "scheduled")} trigger={<Button size="sm" variant="ghost">{t("slResume")}</Button>} />}
                      {s.status !== "distributed" && s.status !== "cancelled" && <ConfirmAction destructive title={t("slCancelTranche")} onConfirm={setSched(s.id, "cancelled")} trigger={<Button size="sm" variant="ghost">{t("cancel")}</Button>} />}
                    </span>
                  </div>
                  {rec && <p dir="ltr" className="break-all font-mono">{rec.tx_hash} · {rec.onchain_verified ? t("slOnchainVerified") : t("slOnchainUnverified")}</p>}
                  {s.status === "approved" && (
                    blocker ? <p className="flex items-center gap-1 text-muted-foreground"><Lock className="size-3" />{blocker}</p> : (
                      <div className="flex gap-2">
                        <Input dir="ltr" value={tx[s.id] ?? ""} onChange={(e) => setTx({ ...tx, [s.id]: e.target.value })} placeholder={t("slTxHash")} aria-label={t("slTxHash")} />
                        <ConfirmAction title={t("slRecordDistribution")} description={t("slRecordDistributionHint")} onConfirm={() => run(() => supabase.rpc("presale_record_distribution", { _schedule: s.id, _tx_hash: tx[s.id] ?? "" }))}
                          trigger={<Button size="sm" variant="gold">{t("slRecordDistribution")}</Button>} />
                      </div>
                    )
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
