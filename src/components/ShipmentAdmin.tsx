import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { formatDate, formatMoney, useI18n } from "@/lib/i18n";
import { isValidMobile, normalizeDigits } from "@/lib/validators";

/** Admin: after payment, record the delivery name/phone/address and tracking code of physical orders. */
export function ShipmentAdmin() {
  const { t } = useI18n();
  const { data } = useQuery({
    queryKey: ["adm-ship"],
    queryFn: async () => {
      const { data: orders } = await supabase.from("orders").select("*, products(name_fa,name_en,categories(storefront_group))").in("status", ["paid", "ready", "handed_over"]).order("created_at", { ascending: false }).limit(200);
      const list = (orders ?? []).filter((o) => o.products?.categories?.storefront_group !== "digital");
      const ids = [...new Set(list.map((o) => o.user_id))];
      const { data: profs } = ids.length ? await supabase.from("profiles").select("id,full_name,mobile").in("id", ids) : { data: [] };
      return list.map((o) => ({ o, p: (profs ?? []).find((x) => x.id === o.user_id) }));
    },
  });
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{t("shipAdminHelp")}</p>
      {data?.length === 0 && <p className="text-muted-foreground">{t("shipNone")}</p>}
      {data?.map(({ o, p }) => <ShipRow key={o.id} o={o} p={p} />)}
    </div>
  );
}

type O = { id: string; qty: number; total: number; created_at: string; status: string; province: string | null; city: string | null; address: string | null; postal_code: string | null; ship_name: string | null; ship_phone: string | null; tracking_code: string | null; shipped_at: string | null; products: { name_fa: string; name_en: string } | null };

function ShipRow({ o, p }: { o: O; p: { full_name: string | null; mobile: string | null } | undefined }) {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const [f, setF] = useState({
    ship_name: o.ship_name ?? p?.full_name ?? "", ship_phone: o.ship_phone ?? p?.mobile ?? "",
    province: o.province ?? "", city: o.city ?? "", address: o.address ?? "", postal_code: o.postal_code ?? "", tracking_code: o.tracking_code ?? "",
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const save = async (ship: boolean) => {
    const phone = normalizeDigits(f.ship_phone);
    if (!f.ship_name.trim() || !isValidMobile(phone)) { toast.error(t("invalid_mobile")); return; }
    if (f.address.trim().length < 5 || f.address.length > 500) { toast.error(t("shipBadAddress")); return; }
    const patch = { ...f, ship_phone: phone, postal_code: normalizeDigits(f.postal_code), ...(ship ? { shipped_at: new Date().toISOString() } : {}) };
    const { error } = await supabase.from("orders").update(patch).eq("id", o.id);
    if (error) { toast.error(error.message); return; }
    toast.success(t("saved")); qc.invalidateQueries({ queryKey: ["adm-ship"] });
  };
  return (
    <article className="space-y-2 rounded-xl border border-border bg-card p-4 text-sm">
      <div className="flex flex-wrap justify-between gap-2">
        <b>{formatMoney(o.qty, lang)} × {lang === "fa" ? o.products?.name_fa : o.products?.name_en}</b>
        <span className="text-xs text-muted-foreground">{formatMoney(o.total, lang)} {t("toman")} · {formatDate(o.created_at, lang)} · {o.shipped_at ? `${t("shipSent")} ${formatDate(o.shipped_at, lang)}` : t("shipPending")}</span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Input placeholder={t("fullName")} value={f.ship_name} onChange={set("ship_name")} />
        <Input dir="ltr" inputMode="numeric" placeholder="09xxxxxxxxx" value={f.ship_phone} onChange={set("ship_phone")} />
        <Input placeholder={t("province")} value={f.province} onChange={set("province")} />
        <Input placeholder={t("city")} value={f.city} onChange={set("city")} />
        <Input className="sm:col-span-2" placeholder={t("address")} value={f.address} onChange={set("address")} />
        <Input dir="ltr" placeholder={t("postalCode")} value={f.postal_code} onChange={set("postal_code")} />
        <Input dir="ltr" placeholder={t("trackingCode")} value={f.tracking_code} onChange={set("tracking_code")} />
      </div>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => save(false)}>{t("save")}</Button>
        <Button size="sm" variant="gold" onClick={() => save(true)}>{t("shipMark")}</Button>
      </div>
    </article>
  );
}
