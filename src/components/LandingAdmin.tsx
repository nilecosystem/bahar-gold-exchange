import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useI18n, type DictKey } from "@/lib/i18n";
import { ICONS, ITEM_GROUPS, STATUSES, adminContractQuery, isEvmAddress, landingItemsQuery, landingSectionsQuery, landingSettingsQuery, publicContractQuery, type LandingItem, type LandingPage } from "@/lib/landing";
import { SiteTextAdmin } from "@/components/SiteTextAdmin";
import { TokenArt } from "@/components/NileToken";

const card = "space-y-4 rounded-xl border border-border bg-card p-5";

async function toDataUrl(file: File, size = 900) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, size / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/webp", 0.85);
}

export function LandingAdmin() {
  const { t } = useI18n();
  const [page, setPage] = useState<LandingPage>("home");
  return (
    <div className="space-y-6">
      <SettingsCard />
      <ContractCard />
      <div className="flex gap-2">
        {(["home", "presale"] as const).map((p) => <Button key={p} size="sm" variant={page === p ? "gold" : "outline"} onClick={() => setPage(p)}>{t(p === "home" ? "lnPageHome" : "lnPagePresale")}</Button>)}
      </div>
      <SectionsCard page={page} />
      {ITEM_GROUPS[page].map((g) => <ItemsCard key={g} section={g} />)}
      <p className="text-sm text-muted-foreground">{t("nhAdmHint")}</p>
      <SiteTextAdmin key={page} initial={page === "home" ? "nh" : "ps"} />
    </div>
  );
}

function SettingsCard() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data } = useQuery(landingSettingsQuery);
  const [yt, setYt] = useState("");
  useEffect(() => { setYt(data?.youtube_url ?? ""); }, [data?.youtube_url]);
  const save = async (patch: { token_image_url?: string | null; youtube_url?: string | null; presale_open?: boolean }) => {
    const { error } = await supabase.from("landing_settings").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", 1);
    if (error) { toast.error(t("genericError")); return; }
    toast.success(t("saved")); qc.invalidateQueries({ queryKey: landingSettingsQuery.queryKey });
  };
  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">{t("lnAdmTitle")} — {t("lnSettings")}</h2>
      <div className="flex flex-wrap items-center gap-4">
        <TokenArt className="size-24 object-contain" />
        <div className="space-y-2">
          <Label>{t("lnTokenImage")}</Label>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex h-9 cursor-pointer items-center rounded-md border border-input px-3 text-sm">
              {t("uploadPhoto")}
              <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={async (e) => {
                const f = e.target.files?.[0]; if (!f) return;
                if (f.size > 8_000_000 || !/^image\/(png|jpeg|webp)$/.test(f.type)) { toast.error(t("photoInvalid")); return; }
                save({ token_image_url: await toDataUrl(f) });
              }} />
            </label>
            {data?.token_image_url && <Button size="sm" variant="outline" onClick={() => save({ token_image_url: null })}>{t("reset")}</Button>}
          </div>
        </div>
      </div>
      <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
        <div className="space-y-1"><Label>{t("lnYoutube")}</Label><Input dir="ltr" value={yt} onChange={(e) => setYt(e.target.value)} placeholder="https://youtube.com/@..." /></div>
        <Button variant="gold" onClick={() => { if (yt && !/^https:\/\//.test(yt)) { toast.error(t("genericError")); return; } save({ youtube_url: yt.trim() || null }); }}>{t("save")}</Button>
      </div>
      <label className="flex items-center gap-3 text-sm"><Switch checked={!!data?.presale_open} onCheckedChange={(v) => save({ presale_open: v })} />{t("lnPresaleOpen")}</label>
    </section>
  );
}

function ContractCard() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data: settings } = useQuery(landingSettingsQuery);
  const { data: saved } = useQuery(adminContractQuery);
  const [addr, setAddr] = useState("");
  useEffect(() => { setAddr(saved ?? ""); }, [saved]);
  const refresh = () => Promise.all([adminContractQuery, landingSettingsQuery, publicContractQuery].map((q) => qc.invalidateQueries({ queryKey: q.queryKey })));
  const update = async (patch: { contract_address?: string | null; contract_public?: boolean }) => {
    const { error } = await supabase.from("landing_settings").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", 1);
    if (error) { toast.error(t("genericError")); return; }
    await refresh(); toast.success(t("saved"));
  };
  const saveAddress = () => {
    const v = addr.trim();
    if (v && !isEvmAddress(v)) { toast.error(t("lnContractInvalid")); return; }
    update(v ? { contract_address: v } : { contract_address: null, contract_public: false });
  };
  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">{t("lnContract")}</h2>
      <p className="text-sm text-muted-foreground">{t("lnContractNetwork")}: <span dir="ltr" className="font-medium text-foreground">{settings?.contract_network ?? "BNB Smart Chain (BEP-20)"}</span></p>
      <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
        <div className="space-y-1">
          <Label htmlFor="contract-address">{t("lnContract")}</Label>
          <Input id="contract-address" dir="ltr" className="font-mono" value={addr} onChange={(e) => setAddr(e.target.value)} placeholder="0x…" />
        </div>
        <Button variant="gold" onClick={saveAddress}>{t("save")}</Button>
      </div>
      <label className="flex items-center gap-3 text-sm">
        <Switch
          checked={!!settings?.contract_public}
          onCheckedChange={(v) => { if (v && !saved) { toast.error(t("lnContractNeedsAddress")); return; } update({ contract_public: v }); }}
          aria-label={t("lnContractPublic")}
        />
        {t("lnContractPublic")}
      </label>
      {!settings?.contract_public && <p className="text-xs text-muted-foreground">{t("lnContractHidden")}</p>}
    </section>
  );
}

function SectionsCard({ page }: { page: LandingPage }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data = [] } = useQuery(landingSectionsQuery);
  const rows = data.filter((s) => s.page === page).sort((a, b) => a.sort - b.sort);
  const refresh = () => qc.invalidateQueries({ queryKey: landingSectionsQuery.queryKey });
  const update = async (key: string, patch: { sort?: number; visible?: boolean }) => {
    const { error } = await supabase.from("landing_sections").update(patch).eq("page", page).eq("key", key);
    if (error) toast.error(t("genericError"));
  };
  const move = async (i: number, dir: -1 | 1) => {
    const a = rows[i], b = rows[i + dir]; if (!a || !b) return;
    await Promise.all([update(a.key, { sort: b.sort }), update(b.key, { sort: a.sort })]); refresh();
  };
  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">{t("lnSections")}</h2>
      <ul className="divide-y divide-border">
        {rows.map((s, i) => (
          <li key={s.key} className="flex items-center gap-2 py-2">
            <span className="w-6 text-xs text-muted-foreground">{i + 1}</span>
            <span className="min-w-0 flex-1 truncate text-sm">{t(`lnS_${s.key}` as DictKey)}</span>
            <Button size="icon" variant="ghost" aria-label="up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="size-4" /></Button>
            <Button size="icon" variant="ghost" aria-label="down" disabled={i === rows.length - 1} onClick={() => move(i, 1)}><ArrowDown className="size-4" /></Button>
            <Switch aria-label={t("lnVisible")} checked={s.visible} onCheckedChange={async (v) => { await update(s.key, { visible: v }); refresh(); }} />
          </li>
        ))}
      </ul>
    </section>
  );
}

type Draft = Omit<LandingItem, "id" | "created_at"> & { id?: string };
const empty = (section: string, sort: number): Draft => ({ section, sort, visible: true, title_fa: "", title_en: "", body_fa: null, body_en: null, value_fa: null, value_en: null, status: null, href: null, image_url: null, icon: null });

function ItemsCard({ section }: { section: string }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data = [] } = useQuery(landingItemsQuery);
  const items = data.filter((i) => i.section === section).sort((a, b) => a.sort - b.sort);
  const [adding, setAdding] = useState<Draft | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: landingItemsQuery.queryKey });
  return (
    <section className={card}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold">{t(`lnI_${section}` as DictKey)}</h3>
        <Button size="sm" variant="outline" onClick={() => setAdding(empty(section, (items.at(-1)?.sort ?? 0) + 1))}><Plus className="size-4" />{t("lnAddItem")}</Button>
      </div>
      {items.map((it) => <ItemEditor key={it.id} item={it} onDone={refresh} />)}
      {adding && <ItemEditor item={adding} onDone={() => { setAdding(null); refresh(); }} onCancel={() => setAdding(null)} />}
    </section>
  );
}

function ItemEditor({ item, onDone, onCancel }: { item: Draft; onDone: () => void; onCancel?: () => void }) {
  const { t } = useI18n();
  const [d, setD] = useState<Draft>(item);
  const set = (patch: Partial<Draft>) => setD({ ...d, ...patch });
  const nul = (v: string) => (v.trim() ? v : null);
  const save = async () => {
    if (!d.title_fa.trim() && !d.title_en.trim()) { toast.error(t("genericError")); return; }
    if (d.href && !/^(https:\/\/|\/)/.test(d.href)) { toast.error(t("genericError")); return; }
    const { id, ...row } = d;
    const { error } = id ? await supabase.from("landing_items").update(row).eq("id", id) : await supabase.from("landing_items").insert(row);
    if (error) { toast.error(t("genericError")); return; }
    toast.success(t("saved")); onDone();
  };
  const remove = async () => {
    if (!d.id || !confirm(t("delete") + "?")) return;
    const { error } = await supabase.from("landing_items").delete().eq("id", d.id);
    if (error) { toast.error(t("genericError")); return; }
    onDone();
  };
  return (
    <div className="space-y-2 rounded-lg border border-border p-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <Input placeholder={`${t("lnTitle")} (فارسی)`} value={d.title_fa} onChange={(e) => set({ title_fa: e.target.value })} />
        <Input dir="ltr" placeholder={`${t("lnTitle")} (English)`} value={d.title_en} onChange={(e) => set({ title_en: e.target.value })} />
        <Textarea rows={2} placeholder={`${t("lnBody")} (فارسی)`} value={d.body_fa ?? ""} onChange={(e) => set({ body_fa: nul(e.target.value) })} />
        <Textarea rows={2} dir="ltr" placeholder={`${t("lnBody")} (English)`} value={d.body_en ?? ""} onChange={(e) => set({ body_en: nul(e.target.value) })} />
        <Input placeholder={`${t("lnValue")} (فارسی)`} value={d.value_fa ?? ""} onChange={(e) => set({ value_fa: nul(e.target.value) })} />
        <Input dir="ltr" placeholder={`${t("lnValue")} (English)`} value={d.value_en ?? ""} onChange={(e) => set({ value_en: nul(e.target.value) })} />
        <Input dir="ltr" placeholder={`${t("lnLink")} — https://… / /page`} value={d.href ?? ""} onChange={(e) => set({ href: nul(e.target.value) })} />
        <div className="flex gap-2">
          <select aria-label={t("lnIcon")} className="h-9 flex-1 rounded-md border border-input bg-background px-2 text-sm" value={d.icon ?? ""} onChange={(e) => set({ icon: e.target.value || null })}>
            <option value="">{t("lnIcon")} —</option>{ICONS.map((i) => <option key={i} value={i}>{i}</option>)}
          </select>
          <select aria-label={t("lnStatus")} className="h-9 flex-1 rounded-md border border-input bg-background px-2 text-sm" value={d.status ?? ""} onChange={(e) => set({ status: e.target.value || null })}>
            {STATUSES.map((s) => <option key={s} value={s}>{s || `${t("lnStatus")} —`}</option>)}
          </select>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm"><Switch checked={d.visible} onCheckedChange={(v) => set({ visible: v })} />{t("lnVisible")}</label>
        <label className="flex items-center gap-2 text-sm">#<Input type="number" className="h-8 w-20" value={d.sort} onChange={(e) => set({ sort: Number(e.target.value) || 0 })} /></label>
        <label className="inline-flex h-8 cursor-pointer items-center rounded-md border border-input px-2 text-xs">
          {t("uploadPhoto")}
          <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f && f.size < 8_000_000) set({ image_url: await toDataUrl(f, 640) }); }} />
        </label>
        {d.image_url && <><img src={d.image_url} alt="" className="size-8 rounded object-cover" /><Button size="sm" variant="ghost" onClick={() => set({ image_url: null })}>×</Button></>}
        <div className="ms-auto flex gap-2">
          <Button size="sm" variant="gold" onClick={save}>{t("save")}</Button>
          {onCancel && <Button size="sm" variant="outline" onClick={onCancel}>{t("cancel")}</Button>}
          {d.id && <Button size="sm" variant="ghost" aria-label={t("delete")} onClick={remove}><Trash2 className="size-4 text-destructive" /></Button>}
        </div>
      </div>
    </div>
  );
}
