import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";

const KINDS = ["staking", "farming", "lp_v3", "lp_v2"] as const;
type Plan = { id: string; kind: string; asset: string; name_fa: string; name_en: string; apy_pct: number | null; lock_days: number; min_amount: number | null; platform: string | null; active: boolean };

export function InvestAdmin() {
  const { t } = useI18n();
  const qc = useQueryClient();
  useEffect(() => { fetch("/api/public/refresh-invest", { method: "POST" }).catch(() => {}); }, []);
  const [kind, setKind] = useState<string>("staking");
  const [q, setQ] = useState("");
  const [n, setN] = useState({ asset: "", name_fa: "", name_en: "", apy: "", lock: "0", min: "", platform: "" });
  const { data: plans = [] } = useQuery({ queryKey: ["adm-invest"], queryFn: async () => (await supabase.from("invest_plans").select("*").order("sort")).data ?? [] });
  const { data: reqs = [] } = useQuery({ queryKey: ["adm-invest-req"], queryFn: async () => (await supabase.from("invest_requests").select("*, invest_plans(name_fa,asset)").order("created_at", { ascending: false }).limit(200)).data ?? [] });
  const refresh = () => qc.invalidateQueries({ queryKey: ["adm-invest"] });
  const add = async () => {
    if (!n.asset || !n.name_fa) return void toast.error(t("ivBadAmt"));
    const { error } = await supabase.from("invest_plans").insert({ kind, asset: n.asset.toUpperCase(), name_fa: n.name_fa, name_en: n.name_en || n.name_fa, apy_pct: Number(n.apy) || null, lock_days: Number(n.lock) || 0, min_amount: Number(n.min) || null, platform: n.platform || null, sort: 999 });
    if (error) toast.error(error.message); else { toast.success("✓"); setN({ asset: "", name_fa: "", name_en: "", apy: "", lock: "0", min: "", platform: "" }); refresh(); }
  };
  const setReq = async (id: string, status: string) => { const { error } = await supabase.from("invest_requests").update({ status }).eq("id", id); if (error) toast.error(error.message); else qc.invalidateQueries({ queryKey: ["adm-invest-req"] }); };
  const list = plans.filter((p) => p.kind === kind && (!q || p.asset.includes(q.toUpperCase())));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">{KINDS.map((k) => <Button key={k} size="sm" variant={kind === k ? "default" : "outline"} onClick={() => setKind(k)}>{t(`ivK_${k}`)} ({plans.filter((p) => p.kind === k).length})</Button>)}</div>
      <section className="rounded-lg border border-border p-3">
        <h3 className="mb-2 font-bold">{t("ivAdd")} — {t(`ivK_${kind}` as never)}</h3>
        <div className="grid gap-2 sm:grid-cols-4">
          <Input placeholder={t("ivAsset")} dir="ltr" value={n.asset} onChange={(e) => setN({ ...n, asset: e.target.value })} />
          <Input placeholder={t("ivNameFa")} value={n.name_fa} onChange={(e) => setN({ ...n, name_fa: e.target.value })} />
          <Input placeholder="Name (EN)" dir="ltr" value={n.name_en} onChange={(e) => setN({ ...n, name_en: e.target.value })} />
          <Input placeholder={t("ivPlatform")} value={n.platform} onChange={(e) => setN({ ...n, platform: e.target.value })} />
          <Input placeholder="APY %" dir="ltr" value={n.apy} onChange={(e) => setN({ ...n, apy: e.target.value })} />
          <Input placeholder={t("ivLock")} dir="ltr" value={n.lock} onChange={(e) => setN({ ...n, lock: e.target.value })} />
          <Input placeholder={t("ivMin")} dir="ltr" value={n.min} onChange={(e) => setN({ ...n, min: e.target.value })} />
          <Button onClick={add}>{t("ivAdd")}</Button>
        </div>
      </section>
      <Input placeholder={t("cryptoSearch")} value={q} onChange={(e) => setQ(e.target.value)} />
      <div>{list.map((p) => <PlanRow key={p.id} p={p} onDone={refresh} />)}</div>
      <section>
        <h3 className="mb-2 font-bold">{t("ivRequests")}</h3>
        {reqs.length === 0 && <p className="text-sm text-muted-foreground">—</p>}
        {reqs.map((r) => (
          <div key={r.id} className="mb-2 rounded-lg border border-border p-2 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{r.invest_plans?.name_fa} · <span dir="ltr">{Number(r.amount)} {r.invest_plans?.asset}</span> · <span className="text-primary">{t(`ivSt_${r.status}` as never)}</span></span>
              <span className="flex gap-1">{["active", "done", "rejected"].map((s) => <Button key={s} size="sm" variant="outline" onClick={() => setReq(r.id, s)}>{t(`ivSt_${s}` as never)}</Button>)}</span>
            </div>
            <InvestSteps status={r.status} />
          </div>
        ))}
      </section>
    </div>
  );
}

const INVEST_STEPS = ["new", "active", "done"] as const;
function InvestSteps({ status }: { status: string }) {
  const { t } = useI18n();
  if (status === "rejected")
    return <p className="mt-2 rounded border border-destructive bg-destructive/10 px-2 py-1 text-center text-[11px] text-destructive">{t("ivSt_rejected")}</p>;
  const idx = Math.max(0, INVEST_STEPS.indexOf(status as (typeof INVEST_STEPS)[number]));
  const labels = ["ivSt_new", "ivSt_active", "ivSt_done"] as const;
  return (
    <ol className="mt-2 grid grid-cols-3 gap-1 text-[11px]">
      {labels.map((l, i) => (
        <li key={l} className={`rounded border px-1 py-1 text-center ${i <= idx ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground"}`}>{i + 1}. {t(l)}</li>
      ))}
    </ol>
  );
}

function PlanRow({ p, onDone }: { p: Plan; onDone: () => void }) {
  const { t } = useI18n();
  const [apy, setApy] = useState(p.apy_pct?.toString() ?? "");
  const [lock, setLock] = useState(String(p.lock_days));
  const [min, setMin] = useState(p.min_amount?.toString() ?? "");
  const save = async (patch: Partial<Plan> = {}) => {
    const { error } = await supabase.from("invest_plans").update({ apy_pct: Number(apy) || null, lock_days: Number(lock) || 0, min_amount: Number(min) || null, ...patch }).eq("id", p.id);
    if (error) toast.error(error.message); else { toast.success("✓"); onDone(); }
  };
  const del = async () => { if (!confirm(t("ivDelete") + "?")) return; const { error } = await supabase.from("invest_plans").delete().eq("id", p.id); if (error) toast.error(error.message); else onDone(); };
  return (
    <div className="mb-2 grid items-center gap-2 rounded-lg border border-border p-2 text-sm sm:grid-cols-[1fr_80px_80px_90px_auto_auto_auto]">
      <span><b dir="ltr">{p.asset}</b> {p.name_fa} {!p.active && <span className="text-xs text-muted-foreground">({t("ivOff")})</span>}</span>
      <Input dir="ltr" title="APY %" value={apy} onChange={(e) => setApy(e.target.value)} />
      <Input dir="ltr" title={t("ivLock")} value={lock} onChange={(e) => setLock(e.target.value)} />
      <Input dir="ltr" title={t("ivMin")} placeholder={t("ivMin")} value={min} onChange={(e) => setMin(e.target.value)} />
      <Button size="sm" onClick={() => save()}>{t("save")}</Button>
      <Button size="sm" variant={p.active ? "outline" : "default"} onClick={() => save({ active: !p.active })}>{p.active ? t("ivDisable") : t("ivEnable")}</Button>
      <Button size="sm" variant="ghost" onClick={del}>{t("ivDelete")}</Button>
    </div>
  );
}
