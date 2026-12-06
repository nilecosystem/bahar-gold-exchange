import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { isValidPlanDraft } from "@/lib/invest-plan";
import type { DictKey } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { FileUploadButton } from '@/components/FileUploadButton';
import { InvestmentPlanArt } from '@/components/InvestmentPlanArt';

const KINDS = ["staking", "farming", "lp_v3", "lp_v2"] as const;
type Plan = { id: string; kind: string; asset: string; name_fa: string; name_en: string; apy_pct: number | null; lock_days: number; min_amount: number | null; platform: string | null; active: boolean; sort: number; note_fa: string | null; note_en: string | null; image_url: string | null; logo_url: string | null };

export function InvestAdmin() {
  const { t } = useI18n();
  const qc = useQueryClient();
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      const token = data.session?.access_token;
      if (token) fetch("/api/public/refresh-invest", { method: "POST", headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
    });
  }, []);
  const [kind, setKind] = useState<string>("staking");
  const [q, setQ] = useState("");
  const [n, setN] = useState({ asset: "", name_fa: "", name_en: "", apy: "", lock: "0", min: "", platform: "", note_fa: "", note_en: "", sort: "999" });
  const { data: plans = [] } = useQuery({ queryKey: ["adm-invest"], queryFn: async () => (await supabase.from("invest_plans").select("*").order("sort")).data ?? [] });
  const { data: reqs = [] } = useQuery({ queryKey: ["adm-invest-req"], queryFn: async () => (await supabase.from("invest_requests").select("*, invest_plans(name_fa,asset)").order("created_at", { ascending: false }).limit(200)).data ?? [] });
  const refresh = () => { void qc.invalidateQueries({queryKey:['adm-invest']}); void qc.invalidateQueries({queryKey:['invest-plans']}); };
  const add = async () => {
    if (!isValidPlanDraft(n)) return void toast.error(t("ivBadAmt"));
    const { error } = await supabase.from("invest_plans").insert({ kind, asset: n.asset.toUpperCase(), name_fa: n.name_fa, name_en: n.name_en || n.name_fa, apy_pct: Number(n.apy) || null, lock_days: Number(n.lock) || 0, min_amount: Number(n.min) || null, platform: n.platform || null, note_fa: n.note_fa || null, note_en: n.note_en || null, sort: Number(n.sort) });
    if (error) toast.error(error.message); else { toast.success("✓"); setN({ asset: "", name_fa: "", name_en: "", apy: "", lock: "0", min: "", platform: "", note_fa: "", note_en: "", sort: "999" }); refresh(); }
  };
  const setReq = async (id: string, status: string) => { const { error } = await supabase.from("invest_requests").update({ status }).eq("id", id); if (error) toast.error(error.message); else qc.invalidateQueries({ queryKey: ["adm-invest-req"] }); };
  const list = plans.filter((p) => p.kind === kind && (!q || [p.asset,p.name_en,p.name_fa,p.platform??''].some(value=>value.toLowerCase().includes(q.toLowerCase()))));

  return (
    <div className="space-y-6">
      <section className="space-y-2 border-b border-border pb-4"><h3 className="font-semibold">{t("payOverview")}</h3><p className="text-sm text-muted-foreground">{t("payMarketInfo")}</p><p className="text-sm text-muted-foreground">{t("payInvestInfo")}</p><p className="text-sm text-muted-foreground">{t("payShopifyInfo")}</p></section>
      <div className="flex flex-wrap gap-2">{KINDS.map((k) => <Button key={k} size="sm" variant={kind === k ? "default" : "outline"} onClick={() => setKind(k)}>{t(`ivK_${k}`)} ({plans.filter((p) => p.kind === k).length})</Button>)}</div>
      <details className="border-b border-border pb-4">
        <summary className="cursor-pointer font-bold">{t("ivAdd")} — {t(`ivK_${kind}` as never)}</summary>
        <div className="grid gap-2 sm:grid-cols-4">
          <Input placeholder={t("ivAsset")} dir="ltr" value={n.asset} onChange={(e) => setN({ ...n, asset: e.target.value })} />
          <Input placeholder={t("ivNameFa")} value={n.name_fa} onChange={(e) => setN({ ...n, name_fa: e.target.value })} />
          <Input placeholder="Name (EN)" dir="ltr" value={n.name_en} onChange={(e) => setN({ ...n, name_en: e.target.value })} />
          <Input placeholder={t("ivPlatform")} value={n.platform} onChange={(e) => setN({ ...n, platform: e.target.value })} />
          <Input placeholder="APY %" dir="ltr" value={n.apy} onChange={(e) => setN({ ...n, apy: e.target.value })} />
          <Input placeholder={t("ivLock")} dir="ltr" value={n.lock} onChange={(e) => setN({ ...n, lock: e.target.value })} />
          <Input placeholder={t("ivMin")} dir="ltr" value={n.min} onChange={(e) => setN({ ...n, min: e.target.value })} />
          <Textarea aria-label={t("ivNoteFa")} placeholder={t("ivNoteFa")} value={n.note_fa} onChange={(e) => setN({ ...n, note_fa: e.target.value })} />
          <Textarea aria-label={t("ivNoteEn")} placeholder={t("ivNoteEn")} dir="ltr" value={n.note_en} onChange={(e) => setN({ ...n, note_en: e.target.value })} />
          <Input aria-label={t("ivSort")} placeholder={t("ivSort")} type="number" value={n.sort} onChange={(e) => setN({ ...n, sort: e.target.value })} />
          <Button onClick={add}>{t("ivAdd")}</Button>
        </div>
      </details>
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
            <RequestNote id={r.id} initial={r.admin_note ?? ""} />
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

function RequestNote({ id, initial }: { id: string; initial: string }) {
  const { t } = useI18n();
  const [note, setNote] = useState(initial);
  return <div className="mt-3 flex gap-2"><Input aria-label={t("ivAdminNote")} placeholder={t("ivAdminNote")} value={note} onChange={(e) => setNote(e.target.value)} /><Button size="sm" variant="outline" onClick={async () => { const { error } = await supabase.from("invest_requests").update({ admin_note: note }).eq("id", id); if (error) toast.error(error.message); else toast.success(t("saved")); }}>{t("save")}</Button></div>;
}

function PlanRow({ p, onDone }: { p: Plan; onDone: () => void }) {
  const { t, lang } = useI18n();
  const [draft, setDraft] = useState({ asset: p.asset, name_fa: p.name_fa, name_en: p.name_en, platform: p.platform ?? "", apy: p.apy_pct?.toString() ?? "", lock: String(p.lock_days), min: p.min_amount?.toString() ?? "", sort: String(p.sort), note_fa: p.note_fa ?? "", note_en: p.note_en ?? "", kind: p.kind });
  const [busy, setBusy] = useState(false);
  const [image, setImage] = useState(p.image_url ?? '');
  const [logo, setLogo] = useState(p.logo_url ?? '');
  const save = async (patch: Partial<Plan> = {}) => {
    if (!isValidPlanDraft(draft)) return void toast.error(t("ivBadAmt"));
    setBusy(true);
    const { error } = await supabase.from("invest_plans").update({ asset: draft.asset.trim().toUpperCase(), name_fa: draft.name_fa.trim(), name_en: draft.name_en.trim(), platform: draft.platform || null, kind: draft.kind, apy_pct: draft.apy === "" ? null : Number(draft.apy), lock_days: Number(draft.lock), min_amount: draft.min === "" ? null : Number(draft.min), sort: Number(draft.sort), note_fa: draft.note_fa || null, note_en: draft.note_en || null, image_url: image || null, logo_url: logo || null, ...patch }).eq("id", p.id);
    setBusy(false);
    if (error) toast.error(error.message); else { toast.success(t("saved")); onDone(); }
  };
  const del = async () => { if (!confirm(t("ivDelete") + "?")) return; const { error } = await supabase.from("invest_plans").delete().eq("id", p.id); if (error) toast.error(error.message); else onDone(); };
  const fields: { key: "asset" | "name_fa" | "name_en" | "platform" | "apy" | "lock" | "min" | "sort"; label: DictKey; numeric?: boolean }[] = [
    { key: "asset", label: "ivAsset" }, { key: "name_fa", label: "ivNameFa" }, { key: "name_en", label: "nameEn" }, { key: "platform", label: "ivPlatform" }, { key: "apy", label: "ivApy", numeric: true }, { key: "lock", label: "ivLock", numeric: true }, { key: "min", label: "ivMin", numeric: true }, { key: "sort", label: "ivSort", numeric: true },
  ];
  return (
    <details className="mb-3 rounded-lg border border-border p-3 text-sm">
      <summary className="cursor-pointer font-semibold text-primary">{lang === "fa" ? p.name_fa : p.name_en} · {p.asset} · {p.active ? t("ivSt_active") : t("ivOff")}</summary>
      <div className="mt-4 max-w-sm overflow-hidden rounded-lg"><InvestmentPlanArt image={image||null} logo={logo||null} asset={p.asset} admin /></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor={`image-${p.id}`}>{t('ivImage')}</Label><Input id={`image-${p.id}`} value={image} onChange={e=>setImage(e.target.value)} /><FileUploadButton kind="logo" folder="invest-images" label={t('ivImage')} onUploaded={setImage} /></div><div className="space-y-2"><Label htmlFor={`logo-${p.id}`}>{t('ivLogo')}</Label><Input id={`logo-${p.id}`} value={logo} onChange={e=>setLogo(e.target.value)} /><FileUploadButton kind="logo" folder="invest-logos" label={t('ivLogo')} onUploaded={setLogo} /></div></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
        {fields.map(({ key, label, numeric }) => <div key={key} className="space-y-1"><Label htmlFor={`${p.id}-${key}`}>{t(label)}</Label><Input id={`${p.id}-${key}`} type={numeric ? "number" : "text"} step={numeric ? "any" : undefined} value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} /></div>)}
        <div className="space-y-1"><Label htmlFor={`${p.id}-kind`}>{t("ivTitle")}</Label><select id={`${p.id}-kind`} className="w-full rounded-md border border-input bg-background p-2" value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value })}>{KINDS.map((kind) => <option key={kind} value={kind}>{t(`ivK_${kind}`)}</option>)}</select></div>
        <div className="space-y-1 sm:col-span-2"><Label htmlFor={`${p.id}-fa`}>{t("ivNoteFa")}</Label><Textarea id={`${p.id}-fa`} dir="rtl" rows={4} value={draft.note_fa} onChange={(e) => setDraft({ ...draft, note_fa: e.target.value })} /></div>
        <div className="space-y-1 sm:col-span-2"><Label htmlFor={`${p.id}-en`}>{t("ivNoteEn")}</Label><Textarea id={`${p.id}-en`} dir="ltr" rows={4} value={draft.note_en} onChange={(e) => setDraft({ ...draft, note_en: e.target.value })} /></div>
      </div>
      {p.platform?.startsWith("OKX") && <p className="mt-3 text-xs text-muted-foreground">{t("ivAutoNote")}</p>}
      <div className="mt-4 flex flex-wrap gap-2"><Button disabled={busy} size="sm" onClick={() => save()}>{t("save")}</Button><Button disabled={busy} size="sm" variant="outline" onClick={() => save({ active: !p.active })}>{p.active ? t("ivDisable") : t("ivEnable")}</Button><Button disabled={busy} size="sm" variant="ghost" onClick={del}>{t("ivDelete")}</Button></div>
    </details>
  );
}
