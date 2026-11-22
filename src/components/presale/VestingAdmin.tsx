import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import type { TablesUpdate } from "@/integrations/supabase/types";
import { useI18n } from "@/lib/i18n";
import { tokensAdminQuery } from "@/lib/launch";
import { vestingQuery } from "@/lib/presale";
import { ConfirmAction, Field, card, sel, usePresaleRun } from "./shared";

const empty = { name_fa: "", name_en: "", token_id: "", tge_percent: "100", cliff_days: "0", vesting_days: "0", interval_days: "30" };

/** Validates a vesting draft; mirrors the table CHECKs. */
export function vestingProblem(d: typeof empty) {
  const tge = Number(d.tge_percent), cliff = Number(d.cliff_days), vest = Number(d.vesting_days), int = Number(d.interval_days);
  if (!d.name_en.trim()) return true;
  if (!(tge >= 0 && tge <= 100) || ![cliff, vest, int].every((n) => Number.isInteger(n) && n >= 0 && n <= 3650) || int < 1) return true;
  return tge < 100 && vest <= 0;
}

export function VestingAdmin() {
  const { t } = useI18n();
  const run = usePresaleRun();
  const { data: rows = [] } = useQuery(vestingQuery);
  const { data: tokens = [] } = useQuery(tokensAdminQuery);
  const [d, setD] = useState(empty);
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setD({ ...d, [k]: e.target.value });
  const add = async () => {
    if (vestingProblem(d)) { toast.error(t("slInvalidVesting")); return; }
    const ok = await run(() => supabase.from("vesting_schedules").insert({
      name_fa: d.name_fa.trim(), name_en: d.name_en.trim(), token_id: d.token_id || null, tge_percent: Number(d.tge_percent),
      cliff_days: Number(d.cliff_days), vesting_days: Number(d.vesting_days), interval_days: Number(d.interval_days),
    }));
    if (ok) setD(empty);
  };
  const patch = (id: string, p: TablesUpdate<"vesting_schedules">) => run(() => supabase.from("vesting_schedules").update(p).eq("id", id));
  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">{t("slVesting")}</h2>
      <p className="text-xs text-muted-foreground">{t("slVestingHint")}</p>
      {rows.length === 0 && <p className="text-sm text-muted-foreground">{t("slNoVestingRows")}</p>}
      <ul className="space-y-2">
        {rows.map((v) => (
          <li key={v.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3 text-sm">
            <span className="font-semibold">{v.name_en}{v.name_fa && ` · ${v.name_fa}`}</span>
            <span className="text-muted-foreground" dir="ltr">{v.tokens?.symbol ?? t("slAnyToken")}</span>
            <span className="text-muted-foreground">{t("slVestingSummary").replace("{tge}", String(v.tge_percent)).replace("{cliff}", String(v.cliff_days)).replace("{vest}", String(v.vesting_days)).replace("{int}", String(v.interval_days))}</span>
            <label className="ms-auto flex items-center gap-2"><Switch checked={v.active} onCheckedChange={(x) => patch(v.id, { active: x })} aria-label={t("slActive")} />{t("slActive")}</label>
            <ConfirmAction destructive title={t("delete")} onConfirm={() => run(() => supabase.from("vesting_schedules").delete().eq("id", v.id))} trigger={<Button size="icon" variant="ghost" aria-label={t("delete")}><Trash2 /></Button>} />
          </li>
        ))}
      </ul>
      <div className="grid gap-2 sm:grid-cols-4">
        <Field label={`${t("slName")} (EN)`} htmlFor="vs-en"><Input id="vs-en" dir="ltr" value={d.name_en} onChange={set("name_en")} /></Field>
        <Field label={`${t("slName")} (FA)`} htmlFor="vs-fa"><Input id="vs-fa" dir="rtl" value={d.name_fa} onChange={set("name_fa")} /></Field>
        <Field label={t("slToken")} htmlFor="vs-tok"><select id="vs-tok" className={`${sel} w-full`} value={d.token_id} onChange={set("token_id")}><option value="">{t("slAnyToken")}</option>{tokens.map((x) => <option key={x.id} value={x.id}>{x.symbol}</option>)}</select></Field>
        <Field label={t("slTgePercent")} htmlFor="vs-tge"><Input id="vs-tge" dir="ltr" inputMode="decimal" value={d.tge_percent} onChange={set("tge_percent")} /></Field>
        <Field label={t("slCliffDays")} htmlFor="vs-cliff"><Input id="vs-cliff" dir="ltr" inputMode="numeric" value={d.cliff_days} onChange={set("cliff_days")} /></Field>
        <Field label={t("slVestingDays")} htmlFor="vs-vest"><Input id="vs-vest" dir="ltr" inputMode="numeric" value={d.vesting_days} onChange={set("vesting_days")} /></Field>
        <Field label={t("slIntervalDays")} htmlFor="vs-int"><Input id="vs-int" dir="ltr" inputMode="numeric" value={d.interval_days} onChange={set("interval_days")} /></Field>
        <Button variant="gold" className="self-end" onClick={add}><Plus />{t("slAddVesting")}</Button>
      </div>
    </section>
  );
}
