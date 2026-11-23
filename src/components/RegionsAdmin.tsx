import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { isRegionCode, regionsQuery } from "@/lib/gift-cards";

/** Admin: the gift card regions customers can choose at checkout (same price for every region). */
export function RegionsAdmin() {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const { data: regions = [] } = useQuery(regionsQuery);
  const [draft, setDraft] = useState({ code: "", fa: "", en: "" });
  const refresh = () => qc.invalidateQueries({ queryKey: ["gift-regions"] });
  const toggle = async (code: string, active: boolean) => {
    const { error } = await supabase.from("gift_card_regions").update({ active }).eq("code", code);
    if (error) toast.error(t("genericError")); else refresh();
  };
  const remove = async (code: string) => {
    if (!window.confirm(t("confirmDelete"))) return;
    const { error } = await supabase.from("gift_card_regions").delete().eq("code", code);
    if (error) toast.error(t("genericError")); else refresh();
  };
  const add = async () => {
    const code = draft.code.trim().toUpperCase();
    if (!isRegionCode(code) || !draft.fa.trim() || !draft.en.trim()) { toast.error(t("invalidRegion")); return; }
    const { error } = await supabase.from("gift_card_regions").insert({ code, name_fa: draft.fa.trim(), name_en: draft.en.trim(), sort: regions.length + 1 });
    if (error) toast.error(t("genericError")); else { setDraft({ code: "", fa: "", en: "" }); refresh(); }
  };
  return (
    <section className="mt-6 space-y-3 rounded-xl border border-border bg-card/90 p-4 backdrop-blur">
      <h2 className="font-bold">{t("admRegions")}</h2>
      <p className="text-xs text-muted-foreground">{t("admRegionsHelp")}</p>
      <div className="flex flex-wrap gap-2">
        {regions.map((r) => (
          <div key={r.code} className={`flex items-center gap-2 rounded-md border border-border px-3 py-1.5 text-sm ${r.active ? "" : "opacity-60"}`}>
            <b dir="ltr">{r.code}</b>{lang === "fa" ? r.name_fa : r.name_en}
            <Switch checked={r.active} onCheckedChange={(v) => toggle(r.code, v)} aria-label={`${t("visible")} · ${r.code}`} />
            <button onClick={() => remove(r.code)} aria-label={`${t("delete")} · ${r.code}`}><Trash2 className="size-4 text-destructive" /></button>
          </div>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-[8rem_1fr_1fr_auto]">
        <Input dir="ltr" placeholder={t("regionCode")} maxLength={6} value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value })} />
        <Input placeholder={t("nameFa")} value={draft.fa} onChange={(e) => setDraft({ ...draft, fa: e.target.value })} />
        <Input dir="ltr" placeholder={t("nameEn")} value={draft.en} onChange={(e) => setDraft({ ...draft, en: e.target.value })} />
        <Button variant="gold" onClick={add}><Plus className="size-4" />{t("addRegion")}</Button>
      </div>
    </section>
  );
}
