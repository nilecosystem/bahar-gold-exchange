import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Eye, EyeOff, Trash2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import type { MenuItem } from "@/lib/menu";
import type { DictKey } from "@/lib/i18n";
import { FileUploadButton } from "@/components/FileUploadButton";
const GROUPS: Record<string, DictKey> = { ecosystem: "ecoAbout", documents: "ecoDocuments", guides: "ecoGuides", products: "ecoProducts", channels: "ecoChannels", risk: "ecoRisk", legal: "ecoTerms" };

const validHref = (h: string) => /^\/[\w\-/?=&.%]*$/.test(h) || /^https:\/\/[^\s]+$/.test(h) || /^mailto:[^\s@]+@[^\s@]+$/.test(h) || /^tel:\+[0-9]{6,15}$/.test(h);

export function MenuAdmin() {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const [items, setItems] = useState<MenuItem[]>([]);
  const [form, setForm] = useState({ location: "header", footer_group: "ecosystem", label_fa: "", label_en: "", href: "" });
  const [editing, setEditing] = useState<string | null>(null);
  const [publish, setPublish] = useState(false);

  const load = async () => setItems(((await supabase.from("menu_items").select("*").order("sort")).data ?? []) as MenuItem[]);
  useEffect(() => { load(); }, []);
  const done = async () => { await load(); qc.invalidateQueries({ queryKey: ["menu"] }); };

  const add = async () => {
    if (!form.label_fa.trim() || !form.label_en.trim() || !validHref(form.href.trim())) { toast.error(t("invalidMenu")); return; }
    const sort = Math.max(0, ...items.filter((i) => i.location === form.location).map((i) => i.sort)) + 1;
    const values = { ...form, href: form.href.trim(), visible: publish };
    const { error } = editing ? await supabase.from("menu_items").update(values).eq("id", editing) : await supabase.from("menu_items").insert({ ...values, sort });
    if (error) { toast.error(t("genericError")); return; }
    setForm({ ...form, label_fa: "", label_en: "", href: "" }); setEditing(null); done();
  };
  const patch = async (id: string, p: Partial<MenuItem>) => { const { error } = await supabase.from("menu_items").update(p).eq("id", id); if (error) return void toast.error(error.message); done(); };
  const remove = async (id: string) => { if (!confirm(t("delete") + "?")) return; const { error } = await supabase.from("menu_items").delete().eq("id", id); if (error) return void toast.error(error.message); done(); };
  const move = async (list: MenuItem[], i: number, dir: -1 | 1) => {
    const a = list[i], b = list[i + dir]; if (!a || !b) return;
    await supabase.from("menu_items").update({ sort: b.sort }).eq("id", a.id);
    await supabase.from("menu_items").update({ sort: a.sort }).eq("id", b.id);
    done();
  };

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-5">
      <h2 className="text-lg font-semibold">{t("admMenu")}</h2>
      <p className="text-sm text-muted-foreground">{t("menuHint")}</p>
      <div className="space-y-3 border-b border-border pb-4">
        <h3 className="font-semibold">{t("documentLinks")}</h3>
        <Button variant="outline" onClick={() => { setEditing(null); setPublish(false); setForm({ location: "footer", footer_group: "documents", label_fa: "", label_en: "", href: "" }); }}>{t("documentAdd")}</Button>
      </div>
      {(["header", "footer"] as const).map((loc) => {
        const list = items.filter((i) => i.location === loc);
        return (
          <div key={loc} className="space-y-2">
            <h3 className="font-medium">{loc === "header" ? t("menuHeader") : t("menuFooter")}</h3>
            {list.map((m, i) => (
              <div key={m.id} className={`flex flex-wrap items-center gap-2 rounded-md border border-border p-2 text-sm ${m.visible ? "" : "opacity-50"}`}>
                <span className="flex-1">{lang === "fa" ? m.label_fa : m.label_en} <span className="text-xs text-muted-foreground" dir="ltr">{m.href}</span></span>
                {m.footer_group === "documents" && <span className="text-xs">{t(m.visible ? "documentPublish" : "documentDraft")}</span>}
                <Button size="icon" variant="ghost" aria-label={t("save") + " / " + t("menuLink")} title={t("menuLink")} onClick={() => { setEditing(m.id); setPublish(m.visible); setForm({ location: m.location, footer_group: m.footer_group, label_fa: m.label_fa, label_en: m.label_en, href: m.href }); }}><Pencil className="size-4" /></Button>
                <Button size="icon" variant="ghost" aria-label="up" onClick={() => move(list, i, -1)}><ArrowUp className="size-4" /></Button>
                <Button size="icon" variant="ghost" aria-label="down" onClick={() => move(list, i, 1)}><ArrowDown className="size-4" /></Button>
                <Button size="icon" variant="ghost" aria-label="visible" onClick={() => patch(m.id, { visible: !m.visible })}>{m.visible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}</Button>
                <Button size="icon" variant="ghost" aria-label="delete" onClick={() => remove(m.id)}><Trash2 className="size-4" /></Button>
              </div>
            ))}
          </div>
        );
      })}
      <div className="grid gap-2 sm:grid-cols-4">
        <select aria-label={t("menuFooter")} className="rounded-md border border-input bg-background p-2 text-sm" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}>
          <option value="header">{t("menuHeader")}</option><option value="footer">{t("menuFooter")}</option>
        </select>
        {form.location === "footer" && <select aria-label={t("ecoContentAdmin")} className="rounded-md border border-input bg-background p-2 text-sm" value={form.footer_group} onChange={(e) => setForm({ ...form, footer_group: e.target.value })}>{Object.entries(GROUPS).map(([key, label]) => <option key={key} value={key}>{t(label)}</option>)}</select>}
        <Input placeholder={t("nameFa")} value={form.label_fa} onChange={(e) => setForm({ ...form, label_fa: e.target.value })} />
        <Input dir="ltr" placeholder={t("nameEn")} value={form.label_en} onChange={(e) => setForm({ ...form, label_en: e.target.value })} />
        <Input dir="ltr" placeholder={t("menuLink")} value={form.href} onChange={(e) => setForm({ ...form, href: e.target.value })} />
        {form.location === "footer" && <FileUploadButton kind="document" folder="footer" onUploaded={(url) => { setForm((f) => ({ ...f, href: url })); toast.success(t("upDone")); }} />}
      </div>
      <label className="flex items-center gap-2 text-sm"><Checkbox checked={publish} onCheckedChange={(v) => setPublish(v === true)} />{t("documentPublish")}</label>
      <Button variant="gold" onClick={add}>{editing ? t("save") : t("menuAdd")}</Button>
      {editing && <Button variant="outline" onClick={() => { setEditing(null); setForm({ ...form, label_fa: "", label_en: "", href: "" }); }}>{t("back")}</Button>}
    </section>
  );
}
