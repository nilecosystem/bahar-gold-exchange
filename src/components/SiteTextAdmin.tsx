import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { defaultTexts, useI18n, type DictKey } from "@/lib/i18n";
import { ecosystemPages } from "@/lib/ecosystem";

type Row = { fa: string; en: string };
const PAGE = 30;

/** Every interface string on the site, searchable by what visitors see, with per-text save/reset. */
export function SiteTextAdmin({ initial = "" }: { initial?: string } = {}) {
  const { t } = useI18n();
  const [q, setQ] = useState(initial);
  const [editedOnly, setEditedOnly] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const [saved, setSaved] = useState<Record<string, Row>>({});
  const [draft, setDraft] = useState<Record<string, Row>>({});

  const load = async () => {
    const { data } = await supabase.from("site_content").select("key, fa, en");
    setSaved(Object.fromEntries((data ?? []).map((r) => [r.key, { fa: r.fa ?? "", en: r.en ?? "" }])));
  };
  useEffect(() => { load(); }, []);
  useEffect(() => { setLimit(PAGE); }, [q, editedOnly]);

  const all = useMemo(() => Object.keys(defaultTexts) as DictKey[], []);
  const matches = useMemo(() => {
    const raw = q.trim(); const s = raw.toLowerCase();
    let list = editedOnly ? all.filter((k) => saved[k]) : all;
    if (/^(nh|ps)$/.test(s)) return list.filter((k) => k.startsWith(s));
    if (!s) return list;
    return list.filter((k) => {
      const d = defaultTexts[k];
      return k.toLowerCase().includes(s) || d.fa.includes(raw) || d.en.toLowerCase().includes(s) || saved[k]?.fa.includes(raw) || saved[k]?.en.toLowerCase().includes(s);
    });
  }, [q, saved, editedOnly, all]);
  const keys = matches.slice(0, limit);

  const val = (k: DictKey) => draft[k] ?? saved[k] ?? { fa: "", en: "" };
  const set = (k: DictKey, patch: Partial<Row>) => setDraft({ ...draft, [k]: { ...val(k), ...patch } });
  const changed = () => window.dispatchEvent(new Event("site-content-changed"));

  const save = async (k: DictKey) => {
    const v = val(k);
    const { error } = await supabase.from("site_content").upsert({ key: k, fa: v.fa.trim() || null, en: v.en.trim() || null, updated_at: new Date().toISOString() });
    if (error) { toast.error(t("genericError")); return; }
    toast.success(t("saved")); await load(); changed();
    const { [k]: _, ...rest } = draft; setDraft(rest);
  };
  const reset = async (k: DictKey) => {
    const { error } = await supabase.from("site_content").delete().eq("key", k);
    if (error) { toast.error(t("genericError")); return; }
    const { [k]: _, ...rest } = draft; setDraft(rest);
    await load(); changed();
  };

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-5">
      <h2 className="text-lg font-semibold">{t("admSiteText")}</h2>
      <p className="text-sm text-muted-foreground">{t("siteTextHint")} {t("stFindHint")}</p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant={q === "" && !editedOnly ? "default" : "outline"} onClick={() => { setQ(""); setEditedOnly(false); }}>{t("stAll")}</Button>
        <Button size="sm" variant={editedOnly ? "default" : "outline"} onClick={() => setEditedOnly(!editedOnly)}>{t("stEdited")} ({Object.keys(saved).length})</Button>
        {["brand", "footer", "eco", "pay"].map((key) => <Button key={key} size="sm" variant={q === key ? "default" : "outline"} onClick={() => setQ(key)}>{key === "eco" ? t("ecoContentAdmin") : key === "pay" ? t("payOverview") : key === "brand" ? t("brand") : t("menuFooter")}</Button>)}
      </div>
      <div className="flex flex-wrap gap-2">{Object.entries(ecosystemPages).map(([page, definition]) => <Button key={page} size="sm" variant="ghost" onClick={() => setQ(definition.body)}>{t(definition.title)}</Button>)}</div>
      <div className="flex flex-wrap items-center gap-3">
        <Input className="max-w-md flex-1" placeholder={t("search")} value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="text-sm text-muted-foreground">{matches.length} / {all.length} {t("stCount")}</span>
      </div>
      <div className="space-y-3">
        {keys.map((k) => (
          <div key={k} className="space-y-2 rounded-lg border border-border p-3">
            <p className="text-xs text-muted-foreground">{defaultTexts[k].fa} · <span dir="ltr">{defaultTexts[k].en}</span>{saved[k] && <span className="ms-2 rounded bg-primary/15 px-1 text-primary">✓</span>}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <Textarea rows={2} dir="rtl" placeholder={defaultTexts[k].fa} value={val(k).fa} onChange={(e) => set(k, { fa: e.target.value })} />
              <Textarea rows={2} dir="ltr" placeholder={defaultTexts[k].en} value={val(k).en} onChange={(e) => set(k, { en: e.target.value })} />
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="gold" onClick={() => save(k)}>{t("save")}</Button>
              {saved[k] && <Button size="sm" variant="outline" onClick={() => reset(k)}>{t("reset")}</Button>}
            </div>
          </div>
        ))}
      </div>
      {matches.length > limit && <Button variant="outline" className="w-full" onClick={() => setLimit(limit + PAGE * 2)}>{t("stMore")} ({matches.length - limit})</Button>}
    </section>
  );
}
