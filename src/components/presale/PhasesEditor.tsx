import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, ChevronDown, ChevronUp, Copy, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { TablesUpdate } from "@/integrations/supabase/types";
import { formatDate, useI18n, type DictKey } from "@/lib/i18n";
import {
  adminActions, adminPaymentMethodsQuery, datesEditable, formatAmount, fromLocalInput, methodMatchesCurrency, methodsEditable, phaseStatsQuery,
  phasesAdminQuery, termsEditable, toLocalInput, vestingQuery, type Campaign, type Phase,
} from "@/lib/presale";
import { ConfirmAction, Field, StatusBadge, noteArg, optPositive, sel, useKycLevels, usePresaleRun } from "./shared";

type PhaseRow = Phase & { presale_phase_payment_methods: { method_id: string }[] };

export function PhasesEditor({ campaign }: { campaign: Campaign }) {
  const { t } = useI18n();
  const run = usePresaleRun();
  const { data: phases = [] } = useQuery(phasesAdminQuery(campaign.id));
  const [open, setOpen] = useState<string | null>(null);
  const closed = ["completed", "cancelled", "archived", "sold_out"].includes(campaign.status);
  const add = async () => {
    const no = (phases.reduce((m, p) => Math.max(m, p.phase_no), 0)) + 1;
    await run(() => supabase.from("presale_phases").insert({ campaign_id: campaign.id, phase_no: no, name_en: `Phase ${no}`, name_fa: `مرحله ${no}` }));
  };
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold">{t("slPhases")} ({phases.length})</h3>
        {!closed && <Button size="sm" variant="outline" onClick={add}><Plus />{t("slAddPhase")}</Button>}
      </div>
      {phases.length === 0 && <p className="text-sm text-muted-foreground">{t("slNoPhases")}</p>}
      <ul className="space-y-2">
        {(phases as PhaseRow[]).map((p, i) => (
          <PhaseItem key={p.id} p={p} campaign={campaign} first={i === 0} last={i === phases.length - 1} open={open === p.id} toggle={() => setOpen(open === p.id ? null : p.id)} />
        ))}
      </ul>
    </section>
  );
}

function PhaseItem({ p, campaign, first, last, open, toggle }: { p: PhaseRow; campaign: Campaign; first: boolean; last: boolean; open: boolean; toggle: () => void }) {
  const { t, lang } = useI18n();
  const run = usePresaleRun();
  const { data: stats } = useQuery(phaseStatsQuery);
  const s = stats?.get(p.id);
  const sold = Number(s?.sold ?? 0), reserved = Number(s?.reserved ?? 0), alloc = Number(p.allocation ?? 0);
  const setStatus = (status: string) => (note: string) => run(() => supabase.rpc("presale_set_status", { _target: "phase", _id: p.id, _status: status, ...noteArg(note) }));
  return (
    <li className="rounded-lg border border-border">
      <div className="flex flex-wrap items-center gap-2 p-3">
        <button type="button" className="flex min-w-0 flex-1 items-center gap-2 text-start" onClick={toggle} aria-expanded={open}>
          {open ? <ChevronUp className="size-4 shrink-0" /> : <ChevronDown className="size-4 shrink-0" />}
          <span className="font-mono text-xs text-muted-foreground">#{p.phase_no}</span>
          <span className="truncate font-medium">{lang === "fa" ? p.name_fa || p.name_en : p.name_en}</span>
        </button>
        {!p.visible && <Badge variant="outline">{t("slHidden")}</Badge>}
        <StatusBadge status={p.status} />
        <span className="text-xs text-muted-foreground" dir="ltr">{p.price_per_token != null ? `${formatAmount(p.price_per_token, lang, 12)} ${campaign.price_currency}` : t("slPriceNotSet")}</span>
        <Button size="icon" variant="ghost" aria-label={t("slMoveUp")} disabled={first} onClick={() => run(() => supabase.rpc("presale_move_phase", { _id: p.id, _dir: -1 }))}><ArrowUp /></Button>
        <Button size="icon" variant="ghost" aria-label={t("slMoveDown")} disabled={last} onClick={() => run(() => supabase.rpc("presale_move_phase", { _id: p.id, _dir: 1 }))}><ArrowDown /></Button>
      </div>
      {alloc > 0 && (
        <div className="space-y-1 px-3 pb-3 text-xs text-muted-foreground">
          <Progress value={Math.min(100, (sold / alloc) * 100)} aria-label={t("slVerifiedSold")} />
          <p dir="ltr">{t("slVerifiedSold")}: {formatAmount(sold, lang)} · {t("slReserved")}: {formatAmount(reserved, lang)} · {t("slAllocation")}: {formatAmount(alloc, lang)} · {t("slOrdersCount")}: {s?.orders ?? 0}</p>
        </div>
      )}
      {open && (
        <div className="space-y-4 border-t border-border p-3">
          <div className="flex flex-wrap gap-2">
            {adminActions(p.status).map((st) => (
              <ConfirmAction key={st} withNote destructive={st === "cancelled"} title={`${t("slMoveTo")} ${t(`slSt_${st}` as DictKey)}`} description={t(`slActHint_${st}` as DictKey)}
                onConfirm={setStatus(st)} trigger={<Button size="sm" variant={st === "cancelled" ? "destructive" : "outline"}>{t(`slAct_${st}` as DictKey)}</Button>} />
            ))}
            <ConfirmAction title={t("slDuplicate")} description={t("slDuplicatePhaseHint")} onConfirm={() => run(() => supabase.rpc("presale_duplicate_phase", { _id: p.id }))}
              trigger={<Button size="sm" variant="outline"><Copy />{t("slDuplicate")}</Button>} />
            {(p.status === "draft" || p.status === "cancelled") && (
              <ConfirmAction destructive title={t("delete")} description={t("slDeleteHint")} onConfirm={() => run(() => supabase.from("presale_phases").delete().eq("id", p.id))}
                trigger={<Button size="sm" variant="ghost"><Trash2 />{t("delete")}</Button>} />
            )}
          </div>
          {!termsEditable(p.status) && <p className="rounded-md border border-dashed border-border p-2 text-xs text-muted-foreground">{t("slPhaseLockedHint")}</p>}
          <PhaseForm p={p} campaign={campaign} />
          <PhaseMethods p={p} campaign={campaign} />
          <p className="text-xs text-muted-foreground">{t("slUpdated")} {formatDate(p.updated_at, lang)}</p>
        </div>
      )}
    </li>
  );
}

function PhaseForm({ p, campaign }: { p: PhaseRow; campaign: Campaign }) {
  const { t } = useI18n();
  const run = usePresaleRun();
  const { data: vesting = [] } = useQuery(vestingQuery);
  const levels = useKycLevels();
  const init = () => ({
    name_fa: p.name_fa, name_en: p.name_en, description_fa: p.description_fa ?? "", description_en: p.description_en ?? "",
    price: p.price_per_token?.toString() ?? "", allocation: p.allocation?.toString() ?? "", min: p.min_purchase?.toString() ?? "",
    max: p.max_purchase?.toString() ?? "", per: p.per_user_max?.toString() ?? "", starts_at: toLocalInput(p.starts_at), ends_at: toLocalInput(p.ends_at),
    min_kyc_level: p.min_kyc_level?.toString() ?? "", vesting: p.vesting_schedule_id ?? "", eligibility_fa: p.eligibility_fa ?? "", eligibility_en: p.eligibility_en ?? "",
    admin_notes: p.admin_notes ?? "",
  });
  const [d, setD] = useState(init);
  const locked = !termsEditable(p.status), datesLocked = !datesEditable(p.status);
  const set = (k: keyof ReturnType<typeof init>) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setD({ ...d, [k]: e.target.value });
  const save = async () => {
    const price = optPositive(d.price), allocation = optPositive(d.allocation), min = optPositive(d.min), max = optPositive(d.max), per = optPositive(d.per);
    if (!d.name_en.trim() || [price, allocation, min, max, per].includes(undefined)) { toast.error(t("slInvalidPhase")); return; }
    if (min != null && max != null && max < min) { toast.error(t("slInvalidLimits")); return; }
    const s = fromLocalInput(d.starts_at), e = fromLocalInput(d.ends_at);
    if (s && e && new Date(e) <= new Date(s)) { toast.error(t("slInvalidDates")); return; }
    const n = (v: string) => v.trim() || null;
    const patch: TablesUpdate<"presale_phases"> = { name_fa: d.name_fa.trim(), name_en: d.name_en.trim(), description_fa: n(d.description_fa), description_en: n(d.description_en), admin_notes: n(d.admin_notes) };
    if (!datesLocked) Object.assign(patch, { starts_at: s, ends_at: e });
    if (!locked) Object.assign(patch, {
      price_per_token: price, allocation, min_purchase: min, max_purchase: max, per_user_max: per,
      min_kyc_level: d.min_kyc_level === "" ? null : Number(d.min_kyc_level), vesting_schedule_id: d.vesting || null,
      eligibility_fa: n(d.eligibility_fa), eligibility_en: n(d.eligibility_en),
    });
    await run(() => supabase.from("presale_phases").update(patch).eq("id", p.id));
  };
  const id = (k: string) => `pf-${p.id}-${k}`;
  const num = (k: "price" | "allocation" | "min" | "max" | "per", label: DictKey, hint?: DictKey) => (
    <Field label={label === "slPricePerToken" ? `${t(label)} (${campaign.price_currency})` : t(label)} htmlFor={id(k)} hint={hint ? t(hint) : undefined}>
      <Input id={id(k)} dir="ltr" inputMode="decimal" disabled={locked} value={d[k]} onChange={set(k)} />
    </Field>
  );
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label={`${t("slPhaseName")} (FA)`} htmlFor={id("nfa")}><Input id={id("nfa")} dir="rtl" value={d.name_fa} onChange={set("name_fa")} /></Field>
        <Field label={`${t("slPhaseName")} (EN)`} htmlFor={id("nen")}><Input id={id("nen")} dir="ltr" value={d.name_en} onChange={set("name_en")} /></Field>
        {num("price", "slPricePerToken")}
        {num("allocation", "slAllocation", "slAllocationHint")}
        {num("min", "slMinPurchase", "slOptional")}
        {num("max", "slMaxPurchase", "slOptional")}
        {num("per", "slPerUserMax", "slOptional")}
        <Field label={t("slStartsAt")} htmlFor={id("s")}><Input id={id("s")} type="datetime-local" disabled={datesLocked} value={d.starts_at} onChange={set("starts_at")} /></Field>
        <Field label={t("slEndsAt")} htmlFor={id("e")}><Input id={id("e")} type="datetime-local" disabled={datesLocked} value={d.ends_at} onChange={set("ends_at")} /></Field>
        <Field label={t("slPhaseKyc")} htmlFor={id("kyc")} hint={t("slPhaseKycHint")}>
          <select id={id("kyc")} className={`${sel} w-full`} disabled={locked} value={d.min_kyc_level} onChange={set("min_kyc_level")}>
            <option value="">{t("slInherit")}</option>{levels.map((l) => <option key={l.level} value={l.level}>{l.level} · {l.name_en}</option>)}
          </select>
        </Field>
        <Field label={t("slVestingSchedule")} htmlFor={id("v")}>
          <select id={id("v")} className={`${sel} w-full`} disabled={locked} value={d.vesting} onChange={set("vesting")}>
            <option value="">{t("slNoVesting")}</option>
            {vesting.filter((v) => v.active && (!v.token_id || v.token_id === campaign.token_id)).map((v) => <option key={v.id} value={v.id}>{v.name_en}</option>)}
          </select>
        </Field>
        <label className="flex items-center gap-2 self-end text-sm"><Switch checked={p.visible} onCheckedChange={(v) => run(() => supabase.from("presale_phases").update({ visible: v }).eq("id", p.id))} aria-label={t("slPhaseVisible")} />{t("slPhaseVisible")}</label>
        <Field label={`${t("slF_description")} (FA)`} htmlFor={id("dfa")}><Textarea id={id("dfa")} dir="rtl" value={d.description_fa} onChange={set("description_fa")} /></Field>
        <Field label={`${t("slF_description")} (EN)`} htmlFor={id("den")}><Textarea id={id("den")} dir="ltr" value={d.description_en} onChange={set("description_en")} /></Field>
        <Field label={`${t("slF_eligibility")} (FA)`} htmlFor={id("efa")}><Textarea id={id("efa")} dir="rtl" disabled={locked} value={d.eligibility_fa} onChange={set("eligibility_fa")} /></Field>
        <Field label={`${t("slF_eligibility")} (EN)`} htmlFor={id("een")}><Textarea id={id("een")} dir="ltr" disabled={locked} value={d.eligibility_en} onChange={set("eligibility_en")} /></Field>
        <Field label={t("slAdminNotes")} htmlFor={id("notes")} hint={t("slAdminNotesHint")} className="sm:col-span-2"><Textarea id={id("notes")} value={d.admin_notes} onChange={set("admin_notes")} /></Field>
      </div>
      <div className="flex gap-2"><Button variant="gold" onClick={save}>{t("save")}</Button><Button variant="ghost" onClick={() => setD(init())}>{t("reset")}</Button></div>
    </div>
  );
}

function PhaseMethods({ p, campaign }: { p: PhaseRow; campaign: Campaign }) {
  const { t, lang } = useI18n();
  const run = usePresaleRun();
  const { data: methods = [] } = useQuery(adminPaymentMethodsQuery);
  const chosen = new Set(p.presale_phase_payment_methods.map((m) => m.method_id));
  const editable = methodsEditable(p.status);
  const usable = methods.filter((m) => m.enabled && !m.coming_soon && methodMatchesCurrency(m, campaign.price_currency));
  const toggle = (id: string, on: boolean) => run(() => on
    ? supabase.from("presale_phase_payment_methods").insert({ phase_id: p.id, method_id: id })
    : supabase.from("presale_phase_payment_methods").delete().eq("phase_id", p.id).eq("method_id", id));
  return (
    <div className="space-y-2">
      <h4 className="text-sm font-semibold">{t("slPaymentMethods")}</h4>
      <p className="text-xs text-muted-foreground">{t("slMethodsHint").replace("{c}", campaign.price_currency)}</p>
      {usable.length === 0 && <p className="text-sm text-muted-foreground">{t("slNoCompatibleMethods")}</p>}
      <ul className="grid gap-2 sm:grid-cols-2">
        {usable.map((m) => (
          <li key={m.id} className="flex items-center gap-2 text-sm">
            <Switch checked={chosen.has(m.id)} disabled={!editable} onCheckedChange={(v) => toggle(m.id, v)} aria-label={m.name_en} />
            <span>{lang === "fa" ? m.name_fa : m.name_en}</span>
            {m.network && <span dir="ltr" className="text-xs text-muted-foreground">{m.network}</span>}
            {m.requires_license && <Badge variant="outline" className="text-[0.65rem]">{t("slNeedsLicense")}</Badge>}
          </li>
        ))}
      </ul>
      {[...chosen].filter((id) => !usable.some((m) => m.id === id)).map((id) => <p key={id} className="text-xs text-destructive">{t("slMethodNowUnavailable")} <span dir="ltr">{id}</span></p>)}
    </div>
  );
}
