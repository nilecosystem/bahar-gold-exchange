import { PdfDocumentLink } from "@/components/PdfDocumentLink";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { TablesUpdate } from "@/integrations/supabase/types";
import { formatDate, useI18n, type DictKey } from "@/lib/i18n";
import { tokensAdminQuery, launchAuditQuery } from "@/lib/launch";
import { FileUploadButton } from "@/components/FileUploadButton";
import { siteFilePath, useSiteFileSrc } from "@/lib/uploads";
import { DOC_KINDS, ROADMAP_STATUSES, countryName, documentsQuery, roadmapQuery, waitlistRegionsQuery } from "@/lib/tokens";

const card = "space-y-4 rounded-xl border border-border bg-card p-5";
const sel = "rounded-md border border-input bg-background p-2 text-sm";

/** Admin editor for everything shown on token pages: roadmaps, documents and waitlist regions. */
export function TokenPagesAdmin() {
  const { t } = useI18n();
  const { data: tokens = [] } = useQuery(tokensAdminQuery);
  const [scope, setScope] = useState<string>("platform");
  return (
    <div className="space-y-6">
      <p className="rounded-lg border border-border bg-muted/40 p-3 text-sm text-muted-foreground">{t("tpIntro")}</p>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">{t("tpScope")}</span>
        <Button size="sm" variant={scope === "platform" ? "gold" : "outline"} onClick={() => setScope("platform")}>{t("rmPlatform")}</Button>
        {tokens.map((tk) => <Button key={tk.id} size="sm" variant={scope === tk.id ? "gold" : "outline"} onClick={() => setScope(tk.id)}>{tk.symbol}</Button>)}
      </div>
      <RoadmapAdmin tokenId={scope === "platform" ? null : scope} />
      <DocsAdmin tokenId={scope === "platform" ? null : scope} />
      <WaitlistAdmin />
    </div>
  );
}

function useRefresh() {
  const qc = useQueryClient();
  return (key: readonly unknown[]) => { qc.invalidateQueries({ queryKey: key }); qc.invalidateQueries({ queryKey: launchAuditQuery.queryKey }); };
}

/** Swaps sort values so the list renumbers cleanly 1..n. */
async function reorder(table: "roadmap_items" | "token_documents", rows: { id: string; sort: number }[], i: number, dir: -1 | 1) {
  if (!rows[i + dir]) return;
  await Promise.all(rows.map((r, k) => {
    const want = k === i ? i + dir + 1 : k === i + dir ? i + 1 : k + 1;
    return r.sort === want ? null : supabase.from(table).update({ sort: want }).eq("id", r.id);
  }));
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block space-y-1 text-sm"><span className="text-muted-foreground">{label}</span>{children}</label>;
}

function RoadmapAdmin({ tokenId }: { tokenId: string | null }) {
  const { t } = useI18n();
  const refresh = useRefresh();
  const { data: all = [] } = useQuery(roadmapQuery);
  const rows = all.filter((r) => r.token_id === tokenId);
  const [title, setTitle] = useState("");
  const patch = async (id: string, p: TablesUpdate<"roadmap_items">) => {
    const { error } = await supabase.from("roadmap_items").update(p).eq("id", id);
    if (error) { toast.error(t("genericError")); return; }
    toast.success(t("saved")); refresh(roadmapQuery.queryKey);
  };
  const add = async () => {
    if (!title.trim()) { toast.error(t("tpTitleRequired")); return; }
    const { error } = await supabase.from("roadmap_items").insert({ token_id: tokenId, title_en: title.trim(), title_fa: title.trim(), sort: rows.length + 1 });
    if (error) { toast.error(t("genericError")); return; }
    setTitle(""); toast.success(t("saved")); refresh(roadmapQuery.queryKey);
  };
  const del = async (id: string) => {
    if (!confirm(t("lcConfirmDelete"))) return;
    const { error } = await supabase.from("roadmap_items").delete().eq("id", id);
    if (error) { toast.error(t("genericError")); return; }
    refresh(roadmapQuery.queryKey);
  };
  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">{t("rmTitle")}</h2>
      {rows.length === 0 && <p className="text-sm text-muted-foreground">{t("rmEmpty")}</p>}
      {rows.map((r, i) => (
        <div key={r.id} className="space-y-3 rounded-lg border border-border p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-6 text-xs text-muted-foreground">{i + 1}</span>
            <span className="min-w-0 flex-1 truncate font-medium">{r.title_en}</span>
            <select className={sel} aria-label={`${t("status")} · ${r.title_en}`} value={r.status} onChange={(e) => patch(r.id, { status: e.target.value })}>
              {ROADMAP_STATUSES.map((s) => <option key={s} value={s}>{t(`rmSt_${s}` as DictKey)}</option>)}
            </select>
            <Switch checked={r.visible} aria-label={t("lnVisible")} onCheckedChange={(v) => patch(r.id, { visible: v })} />
            <Button size="icon" variant="ghost" aria-label="up" disabled={i === 0} onClick={async () => { await reorder("roadmap_items", rows, i, -1); refresh(roadmapQuery.queryKey); }}><ArrowUp className="size-4" /></Button>
            <Button size="icon" variant="ghost" aria-label="down" disabled={i === rows.length - 1} onClick={async () => { await reorder("roadmap_items", rows, i, 1); refresh(roadmapQuery.queryKey); }}><ArrowDown className="size-4" /></Button>
            <Button size="icon" variant="ghost" aria-label={t("delete")} onClick={() => del(r.id)}><Trash2 className="size-4" /></Button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Field label={t("tpTitleEn")}><Input dir="ltr" defaultValue={r.title_en} onBlur={(e) => e.target.value.trim() && e.target.value !== r.title_en && patch(r.id, { title_en: e.target.value.trim() })} /></Field>
            <Field label={t("tpTitleFa")}><Input dir="rtl" defaultValue={r.title_fa} onBlur={(e) => e.target.value !== r.title_fa && patch(r.id, { title_fa: e.target.value })} /></Field>
            <Field label={t("tpPeriodEn")}><Input dir="ltr" placeholder="Q1 2027" defaultValue={r.period_en ?? ""} onBlur={(e) => e.target.value !== (r.period_en ?? "") && patch(r.id, { period_en: e.target.value || null })} /></Field>
            <Field label={t("tpPeriodFa")}><Input dir="rtl" defaultValue={r.period_fa ?? ""} onBlur={(e) => e.target.value !== (r.period_fa ?? "") && patch(r.id, { period_fa: e.target.value || null })} /></Field>
            <Field label={t("tpBodyEn")}><Textarea dir="ltr" defaultValue={r.body_en ?? ""} onBlur={(e) => e.target.value !== (r.body_en ?? "") && patch(r.id, { body_en: e.target.value || null })} /></Field>
            <Field label={t("tpBodyFa")}><Textarea dir="rtl" defaultValue={r.body_fa ?? ""} onBlur={(e) => e.target.value !== (r.body_fa ?? "") && patch(r.id, { body_fa: e.target.value || null })} /></Field>
          </div>
        </div>
      ))}
      <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
        <Field label={t("tpNewMilestone")}><Input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Button variant="gold" onClick={add}><Plus className="size-4" />{t("tpAdd")}</Button>
      </div>
    </section>
  );
}

export function DocsAdmin({ tokenId }: { tokenId: string | null }) {
  const { t, lang } = useI18n();
  const refresh = useRefresh();
  const { data: all = [] } = useQuery(documentsQuery);
  const rows = all.filter((d) => d.token_id === tokenId);
  const [title, setTitle] = useState(""); const [kind, setKind] = useState<string>("whitepaper");
  const patch = async (id: string, p: TablesUpdate<"token_documents">) => {
    if (typeof p.url === "string" && (!siteFilePath(p.url) || !p.url.toLowerCase().endsWith(".pdf"))) { toast.error(t("pdfOnly")); return; }
    const { error } = await supabase.from("token_documents").update(p).eq("id", id);
    if (error) { toast.error(error.message.includes("check") ? t("docNeedUrl") : t("genericError")); refresh(documentsQuery.queryKey); return; }
    toast.success(t("saved")); refresh(documentsQuery.queryKey);
  };
  const add = async () => {
    if (!title.trim()) { toast.error(t("tpTitleRequired")); return; }
    const { error } = await supabase.from("token_documents").insert({ token_id: tokenId, kind, title_en: title.trim(), title_fa: title.trim(), sort: rows.length + 1 });
    if (error) { toast.error(t("genericError")); return; }
    setTitle(""); toast.success(t("saved")); refresh(documentsQuery.queryKey);
  };
  const del = async (id: string) => {
    if (!confirm(t("lcConfirmDelete"))) return;
    const { error } = await supabase.from("token_documents").delete().eq("id", id);
    if (error) { toast.error(t("genericError")); return; }
    refresh(documentsQuery.queryKey);
  };
  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">{t("docTitle")}</h2>
      <p className="text-sm text-muted-foreground">{t("pdfOnly")}</p>
      {rows.length === 0 && <p className="text-sm text-muted-foreground">{t("docEmpty")}</p>}
      {rows.map((d, i) => (
        <div key={d.id} className="space-y-3 rounded-lg border border-border p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="min-w-0 flex-1 truncate font-medium">{d.title_en}</span>
            <select className={sel} aria-label={`${t("docKind")} · ${d.title_en}`} value={d.kind} onChange={(e) => patch(d.id, { kind: e.target.value })}>
              {DOC_KINDS.map((k) => <option key={k} value={k}>{t(`docK_${k}` as DictKey)}</option>)}
            </select>
            <label className="flex items-center gap-2 text-sm"><Switch checked={d.published} disabled={!d.published && !d.url} aria-label={`${t("docPublish")} · ${d.title_en}`} onCheckedChange={(v) => patch(d.id, { published: v })} />{t("docPublish")}</label>
            <Button size="icon" variant="ghost" aria-label="up" disabled={i === 0} onClick={async () => { await reorder("token_documents", rows, i, -1); refresh(documentsQuery.queryKey); }}><ArrowUp className="size-4" /></Button>
            <Button size="icon" variant="ghost" aria-label="down" disabled={i === rows.length - 1} onClick={async () => { await reorder("token_documents", rows, i, 1); refresh(documentsQuery.queryKey); }}><ArrowDown className="size-4" /></Button>
            <Button size="icon" variant="ghost" aria-label={t("delete")} onClick={() => del(d.id)}><Trash2 className="size-4" /></Button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Field label={t("tpTitleEn")}><Input dir="ltr" defaultValue={d.title_en} onBlur={(e) => e.target.value.trim() && e.target.value !== d.title_en && patch(d.id, { title_en: e.target.value.trim() })} /></Field>
            <Field label={t("tpTitleFa")}><Input dir="rtl" defaultValue={d.title_fa} onBlur={(e) => e.target.value !== d.title_fa && patch(d.id, { title_fa: e.target.value })} /></Field>
            <Field label={t("docUrl")}><div className="flex gap-2"><Input key={d.url ?? ""} dir="ltr" placeholder="https://…" defaultValue={d.url ?? ""} onBlur={(e) => { const v = e.target.value.trim(); if (v !== (d.url ?? "")) patch(d.id, v ? { url: v } : { url: null, published: false }); }} />{d.url && <AdminFileLink url={d.url} label={t("docOpenFile")} />}</div><FileUploadButton kind="pdf" folder="documents" onUploaded={(url) => patch(d.id, { url })} /></Field>
            <Field label={t("docVersion")}><Input dir="ltr" placeholder="1.0" defaultValue={d.version ?? ""} onBlur={(e) => e.target.value !== (d.version ?? "") && patch(d.id, { version: e.target.value.trim() || null })} /></Field>
            <Field label={t("tpBodyEn")}><Textarea dir="ltr" defaultValue={d.summary_en ?? ""} onBlur={(e) => e.target.value !== (d.summary_en ?? "") && patch(d.id, { summary_en: e.target.value || null })} /></Field>
            <Field label={t("tpBodyFa")}><Textarea dir="rtl" defaultValue={d.summary_fa ?? ""} onBlur={(e) => e.target.value !== (d.summary_fa ?? "") && patch(d.id, { summary_fa: e.target.value || null })} /></Field>
          </div>
          {d.published_at && <p className="text-xs text-muted-foreground">{t("docPublishedAt")} {formatDate(d.published_at, lang)}</p>}
        </div>
      ))}
      <div className="grid gap-2 sm:grid-cols-[1fr_10rem_auto] sm:items-end">
        <Field label={t("tpNewDoc")}><Input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field label={t("docKind")}><select className={`${sel} w-full`} value={kind} onChange={(e) => setKind(e.target.value)}>{DOC_KINDS.map((k) => <option key={k} value={k}>{t(`docK_${k}` as DictKey)}</option>)}</select></Field>
        <Button variant="gold" onClick={add}><Plus className="size-4" />{t("tpAdd")}</Button>
      </div>
    </section>
  );
}

const waitlistAdminQuery = {
  queryKey: ["token_waitlist", "admin"],
  queryFn: async () => {
    const { data, error } = await supabase.from("token_waitlist").select("*").order("created_at", { ascending: false }).limit(200);
    if (error) throw error;
    return data ?? [];
  },
};

function WaitlistAdmin() {
  const { t, lang } = useI18n();
  const refresh = useRefresh();
  const { data: regions = [] } = useQuery(waitlistRegionsQuery);
  const { data: entries = [] } = useQuery(waitlistAdminQuery);
  const { data: tokens = [] } = useQuery(tokensAdminQuery);
  const [key, setKey] = useState(""); const [en, setEn] = useState(""); const [fa, setFa] = useState("");
  const patch = async (k: string, p: TablesUpdate<"waitlist_regions">) => {
    const { error } = await supabase.from("waitlist_regions").update(p).eq("key", k);
    if (error) { toast.error(t("genericError")); return; }
    toast.success(t("saved")); refresh(waitlistRegionsQuery.queryKey);
  };
  const add = async () => {
    const k = key.trim().toLowerCase();
    if (!/^[a-z_]{2,30}$/.test(k) || !en.trim()) { toast.error(t("wlRegionInvalid")); return; }
    const { error } = await supabase.from("waitlist_regions").insert({ key: k, name_en: en.trim(), name_fa: fa.trim() || en.trim(), sort: regions.length + 1 });
    if (error) { toast.error(t("genericError")); return; }
    setKey(""); setEn(""); setFa(""); refresh(waitlistRegionsQuery.queryKey);
  };
  const del = async (k: string) => {
    if (entries.some((e) => e.region === k)) { toast.error(t("wlRegionInUse")); return; }
    if (!confirm(t("lcConfirmDelete"))) return;
    const { error } = await supabase.from("waitlist_regions").delete().eq("key", k);
    if (error) { toast.error(t("genericError")); return; }
    refresh(waitlistRegionsQuery.queryKey);
  };
  const move = async (i: number, dir: -1 | 1) => {
    const a = regions[i], b = regions[i + dir]; if (!a || !b) return;
    await Promise.all([supabase.from("waitlist_regions").update({ sort: i + dir + 1 }).eq("key", a.key), supabase.from("waitlist_regions").update({ sort: i + 1 }).eq("key", b.key)]);
    refresh(waitlistRegionsQuery.queryKey);
  };
  const sym = (id: string) => tokens.find((x) => x.id === id)?.symbol ?? "—";
  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">{t("wlTitle")}</h2>
      <p className="text-sm text-muted-foreground">{t("wlAdmHint")}</p>
      <ul className="divide-y divide-border">
        {regions.map((r, i) => (
          <li key={r.key} className="flex flex-wrap items-center gap-2 py-2 text-sm">
            <span dir="ltr" className="w-20 font-mono text-xs">{r.key}</span>
            <Input className="h-8 w-32" dir="ltr" defaultValue={r.name_en} aria-label={`EN · ${r.key}`} onBlur={(e) => e.target.value.trim() && e.target.value !== r.name_en && patch(r.key, { name_en: e.target.value.trim() })} />
            <Input className="h-8 w-32" dir="rtl" defaultValue={r.name_fa} aria-label={`FA · ${r.key}`} onBlur={(e) => e.target.value.trim() && e.target.value !== r.name_fa && patch(r.key, { name_fa: e.target.value.trim() })} />
            <span className="text-xs text-muted-foreground">{entries.filter((e) => e.region === r.key).length} {t("wlEntries")}</span>
            <label className="ms-auto flex items-center gap-2"><Switch checked={r.open} aria-label={`${t("wlOpenSwitch")} · ${r.name_en}`} onCheckedChange={(v) => patch(r.key, { open: v })} />{r.open ? t("wlOpen") : t("wlClosedShort")}</label>
            <Button size="icon" variant="ghost" aria-label="up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="size-4" /></Button>
            <Button size="icon" variant="ghost" aria-label="down" disabled={i === regions.length - 1} onClick={() => move(i, 1)}><ArrowDown className="size-4" /></Button>
            <Button size="icon" variant="ghost" aria-label={t("delete")} onClick={() => del(r.key)}><Trash2 className="size-4" /></Button>
          </li>
        ))}
      </ul>
      <div className="grid gap-2 sm:grid-cols-[8rem_1fr_1fr_auto] sm:items-end">
        <Field label={t("wlRegionKey")}><Input dir="ltr" value={key} onChange={(e) => setKey(e.target.value)} placeholder="north_america" /></Field>
        <Field label={t("tpTitleEn")}><Input dir="ltr" value={en} onChange={(e) => setEn(e.target.value)} /></Field>
        <Field label={t("tpTitleFa")}><Input dir="rtl" value={fa} onChange={(e) => setFa(e.target.value)} /></Field>
        <Button variant="gold" onClick={add}><Plus className="size-4" />{t("tpAdd")}</Button>
      </div>
      <h3 className="pt-2 font-semibold">{t("wlRecent")} ({entries.length})</h3>
      {entries.length === 0 ? <p className="text-sm text-muted-foreground">{t("wlNoEntries")}</p> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-sm">
            <thead className="text-xs text-muted-foreground"><tr><th className="p-2 text-start">{t("lcSymbol")}</th><th className="p-2 text-start">{t("wlRegion")}</th><th className="p-2 text-start">{t("wlCountry")}</th><th className="p-2 text-start">{t("date")}</th></tr></thead>
            <tbody>{entries.map((e) => <tr key={e.id} className="border-t border-border"><td className="p-2 font-mono" dir="ltr">{sym(e.token_id)}</td><td className="p-2">{e.region}</td><td className="p-2">{countryName(e.country_code, lang)}</td><td className="p-2 text-muted-foreground">{formatDate(e.created_at, lang)}</td></tr>)}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/** Opens a document from the panel; signed for admins so unpublished documents still open here. */
function AdminFileLink({ url, label }: { url: string; label: string }) {
  const href = useSiteFileSrc(url) ?? url;
  return <PdfDocumentLink url={href} title={label} className="inline-flex h-9 shrink-0 items-center rounded-md border border-input px-3 text-sm text-primary">{label}</PdfDocumentLink>;
}
