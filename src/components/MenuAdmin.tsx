import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Eye, EyeOff, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import type { MenuItem } from "@/lib/menu";

const validHref = (h: string) => /^\/[\w\-/?=&.%]*$/.test(h) || /^https:\/\/[^\s]+$/.test(h);

export function MenuAdmin() {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const [items, setItems] = useState<MenuItem[]>([]);
  const [form, setForm] = useState({ location: "header", label_fa: "", label_en: "", href: "" });

  const load = async () => setItems(((await supabase.from("menu_items").select("*").order("sort")).data ?? []) as MenuItem[]);
  useEffect(() => { load(); }, []);
  const done = async () => { await load(); qc.invalidateQueries({ queryKey: ["menu"] }); };

  const add = async () => {
    if (!form.label_fa.trim() || !form.label_en.trim() || !validHref(form.href.trim())) { toast.error(t("invalidMenu")); return; }
    const sort = Math.max(0, ...items.filter((i) => i.location === form.location).map((i) => i.sort)) + 1;
    const { error } = await supabase.from("menu_items").insert({ ...form, href: form.href.trim(), sort });
    if (error) { toast.error(t("genericError")); return; }
    setForm({ ...form, label_fa: "", label_en: "", href: "" }); done();
  };
  const patch = async (id: string, p: Partial<MenuItem>) => { await supabase.from("menu_items").update(p).eq("id", id); done(); };
  const remove = async (id: string) => { await supabase.from("menu_items").delete().eq("id", id); done(); };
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
      {(["header", "footer"] as const).map((loc) => {
        const list = items.filter((i) => i.location === loc);
        return (
          <div key={loc} className="space-y-2">
            <h3 className="font-medium">{loc === "header" ? t("menuHeader") : t("menuFooter")}</h3>
            {list.map((m, i) => (
              <div key={m.id} className={`flex flex-wrap items-center gap-2 rounded-md border border-border p-2 text-sm ${m.visible ? "" : "opacity-50"}`}>
                <span className="flex-1">{lang === "fa" ? m.label_fa : m.label_en} <span className="text-xs text-muted-foreground" dir="ltr">{m.href}</span></span>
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
        <select className="rounded-md border border-input bg-background p-2 text-sm" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}>
          <option value="header">{t("menuHeader")}</option><option value="footer">{t("menuFooter")}</option>
        </select>
        <Input placeholder={t("nameFa")} value={form.label_fa} onChange={(e) => setForm({ ...form, label_fa: e.target.value })} />
        <Input dir="ltr" placeholder={t("nameEn")} value={form.label_en} onChange={(e) => setForm({ ...form, label_en: e.target.value })} />
        <Input dir="ltr" placeholder={t("menuLink")} value={form.href} onChange={(e) => setForm({ ...form, href: e.target.value })} />
      </div>
      <Button variant="gold" onClick={add}>{t("menuAdd")}</Button>
    </section>
  );
}
