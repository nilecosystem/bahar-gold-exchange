import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";

export const shippingQuery = {
  queryKey: ["shipping_rates"],
  queryFn: async () => (await supabase.from("shipping_rates").select("*").order("sort").order("created_at")).data ?? [],
};

const empty = { direction: "export", country_fa: "", country_en: "", eta_min: "7", eta_max: "14", cost: "", note_fa: "", note_en: "" };

export function ShippingAdmin() {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const { data: rows } = useQuery(shippingQuery);
  const [f, setF] = useState(empty);
  const refresh = () => qc.invalidateQueries({ queryKey: ["shipping_rates"] });

  const add = async () => {
    const min = Number(f.eta_min), max = Number(f.eta_max), cost = f.cost.trim() ? Number(f.cost) : null;
    if (!f.country_fa.trim() || !f.country_en.trim() || !(min >= 0) || !(max >= min) || (cost !== null && !(cost >= 0))) { toast.error(t("invalidShip")); return; }
    const { error } = await supabase.from("shipping_rates").insert({
      direction: f.direction, country_fa: f.country_fa.trim(), country_en: f.country_en.trim(), eta_min: min, eta_max: max,
      cost_toman: cost, note_fa: f.note_fa || null, note_en: f.note_en || null, sort: rows?.length ?? 0,
    });
    if (error) toast.error(t("genericError")); else { toast.success(t("saved")); setF(empty); refresh(); }
  };
  const patch = async (id: string, active: boolean) => { await supabase.from("shipping_rates").update({ active }).eq("id", id); refresh(); };
  const del = async (id: string) => { if (!window.confirm(t("confirmDelete"))) return; await supabase.from("shipping_rates").delete().eq("id", id); refresh(); };
  const set = (k: keyof typeof empty) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });

  return (
    <div className="mt-4 space-y-4">
      <section className="space-y-3 rounded-xl border border-border bg-card p-4">
        <h2 className="font-bold">{t("shipAdminTitle")}</h2>
        <p className="text-xs text-muted-foreground">{t("shipAdminHint")}</p>
        <select aria-label={t("shipDirection")} className="w-full rounded-md border border-input bg-background p-2 text-sm" {...set("direction")}>
          <option value="export">{t("shipOutTitle")}</option>
          <option value="import">{t("shipInTitle")}</option>
        </select>
        <div className="grid gap-2 sm:grid-cols-2">
          <Input placeholder={t("shipCountryFa")} {...set("country_fa")} />
          <Input placeholder={t("shipCountryEn")} dir="ltr" {...set("country_en")} />
          <Input type="number" min={0} placeholder={t("shipEtaMin")} aria-label={t("shipEtaMin")} {...set("eta_min")} />
          <Input type="number" min={0} placeholder={t("shipEtaMax")} aria-label={t("shipEtaMax")} {...set("eta_max")} />
          <Input type="number" min={0} placeholder={t("shipCost")} aria-label={t("shipCost")} {...set("cost")} />
          <Input placeholder={t("shipNoteFa")} {...set("note_fa")} />
          <Input placeholder={t("shipNoteEn")} dir="ltr" {...set("note_en")} />
        </div>
        <Button variant="gold" onClick={add}><Plus className="size-4" />{t("shipAdd")}</Button>
      </section>
      <section className="space-y-2">
        {rows?.map((r) => (
          <div key={r.id} className={`flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-3 text-sm ${r.active ? "" : "opacity-60"}`}>
            <b>{lang === "fa" ? r.country_fa : r.country_en}</b>
            <span className="text-muted-foreground">{t(r.direction === "import" ? "shipInTitle" : "shipOutTitle")}</span>
            <span>{r.eta_min}–{r.eta_max} {t("days")}</span>
            <span>{r.cost_toman != null ? `${Number(r.cost_toman).toLocaleString(lang === "fa" ? "fa-IR" : "en-US")} ${t("toman")}` : t("shipCostAsk")}</span>
            <Switch className="ms-auto" checked={r.active} onCheckedChange={(v) => patch(r.id, v)} aria-label={t("visible")} />
            <button onClick={() => del(r.id)} aria-label={t("delete")}><Trash2 className="size-4 text-destructive" /></button>
          </div>
        ))}
      </section>
    </div>
  );
}
