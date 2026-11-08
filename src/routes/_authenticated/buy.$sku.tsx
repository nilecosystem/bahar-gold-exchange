import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { storePageHead } from "@/lib/page-head";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { errorText, formatMoney, useI18n, type DictKey } from "@/lib/i18n";
import { BRANCHES, deliveryEstimate, useLivePrices } from "@/lib/prices";
import { normalizeDigits } from "@/lib/validators";

export const Route = createFileRoute("/_authenticated/buy/$sku")({
  head: () => storePageHead("خرید سکه و شمش", "انتخاب تعداد، روش تحویل و پرداخت و ثبت سفارش با قیمت فروشگاه نیلی."),
  validateSearch: (s: Record<string, unknown>): { qty?: number } => (Number(s["qty"]) > 0 ? { qty: Math.floor(Number(s["qty"])) } : {}),
  component: Buy,
});

const opt = (active: boolean) => `flex cursor-pointer items-center gap-2 rounded-md border p-3 text-sm ${active ? "border-primary bg-primary/5" : "border-border"}`;

function Buy() {
  const { sku } = Route.useParams();
  const { user } = Route.useRouteContext();
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const { data } = useLivePrices();
  const p = data?.find((x) => x.sku === sku);
  const { data: methods } = useQuery({ queryKey: ["methods"], queryFn: async () => (await supabase.from("payment_methods").select("*").eq("enabled", true).order("sort")).data ?? [] });
  const { data: zones } = useQuery({ queryKey: ["zones"], queryFn: async () => (await supabase.from("delivery_zones").select("*").order("sort")).data ?? [] });
  const { qty: initialQty } = Route.useSearch();
  const [qty, setQty] = useState(initialQty ?? 1);
  const [delivery, setDelivery] = useState<"pickup" | "post">("pickup");
  const [branch, setBranch] = useState(BRANCHES[0]!.id);
  const [addr, setAddr] = useState({ province: "", city: "", address: "", postal: "", capital: true });
  const [payment, setPayment] = useState("");
  const [kyc, setKyc] = useState<{ status: string; level: number } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.from("profiles").select("kyc_status, kyc_level").eq("id", user.id).single()
      .then(({ data }) => setKyc({ status: data?.kyc_status ?? "none", level: data?.kyc_level ?? 0 }));
  }, [user.id]);

  const level = kyc?.status === "approved" ? Math.max(1, kyc.level) : 0;
  const zone = zones?.find((z) => z.province === addr.province);
  const eta = deliveryEstimate(zone, addr.capital);

  const order = async () => {
    if (!payment) { toast.error(t("choosePayment")); return; }
    setBusy(true);
    const { error } = await supabase.rpc("place_order", {
      _sku: sku, _qty: qty, _delivery: delivery, _branch: branch, _payment: payment,
      ...(delivery === "post" ? { _province: addr.province, _city: addr.city, _address: addr.address, _postal: normalizeDigits(addr.postal), _capital: addr.capital } : {}),
    });
    setBusy(false);
    if (error) { toast.error(errorText(error.message, t)); return; }
    toast.success(t("orderPlaced"));
    navigate({ to: "/orders" });
  };

  if (!p) return <main className="mx-auto max-w-lg px-4 py-10"><div className="h-64 animate-pulse rounded-xl bg-card" /></main>;

  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      {p.image_url && <img src={p.image_url} alt={lang === "fa" ? p.name_fa : p.name_en} width={560} height={560} className="mb-5 aspect-square w-full rounded-xl border border-border object-cover shadow-gold" />}
      <h1 className="text-2xl font-bold">{lang === "fa" ? p.name_fa : p.name_en}</h1>
      <p className="tabular mt-2 text-3xl font-extrabold text-primary">{formatMoney(p.buy_price, lang)} <span className="text-base">{t("toman")}</span></p>

      {kyc !== null && level < 1 ? (
        <div className="mt-6 rounded-xl border border-primary/40 bg-card p-5">
          <p>{t("needKyc")}</p>
          <Button variant="gold" className="mt-4" asChild><Link to="/account">{t("goKyc")}</Link></Button>
        </div>
      ) : (
        <div className="mt-6 space-y-5 rounded-xl border border-border bg-card/90 p-5 backdrop-blur">
          <div className="space-y-2">
            <Label>{t("quantity")}</Label>
            <div className="flex items-center gap-3">
              <Button variant="outline" size="icon" onClick={() => setQty(Math.max(1, qty - 1))}>−</Button>
              <span className="tabular w-8 text-center text-lg font-bold">{formatMoney(qty, lang)}</span>
              <Button variant="outline" size="icon" onClick={() => setQty(Math.min(p.max_per_order, p.stock, qty + 1))}>+</Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label>{t("deliveryMethod")}</Label>
            <div className="grid grid-cols-2 gap-2">
              <label className={opt(delivery === "pickup")}><input type="radio" className="accent-primary" checked={delivery === "pickup"} onChange={() => setDelivery("pickup")} />{t("deliveryPickup")}</label>
              <label className={opt(delivery === "post")}><input type="radio" className="accent-primary" checked={delivery === "post"} onChange={() => setDelivery("post")} />{t("deliveryPost")}</label>
            </div>
          </div>

          {delivery === "pickup" ? (
            <div className="space-y-2">
              <Label>{t("branch")}</Label>
              <div className="grid gap-2">
                {BRANCHES.map((b) => (
                  <label key={b.id} className={opt(branch === b.id)}>
                    <input type="radio" name="branch" checked={branch === b.id} onChange={() => setBranch(b.id)} className="accent-primary" />
                    {lang === "fa" ? b.fa : b.en}
                  </label>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1"><Label>{t("province")}</Label>
                <select className="w-full rounded-md border border-input bg-background p-2 text-sm" value={addr.province} onChange={(e) => setAddr({ ...addr, province: e.target.value })}>
                  <option value="">—</option>
                  {zones?.map((z) => <option key={z.province} value={z.province}>{z.province}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className={opt(addr.capital)}><input type="radio" className="accent-primary" checked={addr.capital} onChange={() => setAddr({ ...addr, capital: true })} />{t("cityCapital")}</label>
                <label className={opt(!addr.capital)}><input type="radio" className="accent-primary" checked={!addr.capital} onChange={() => setAddr({ ...addr, capital: false })} />{t("cityOther")}</label>
              </div>
              <div className="space-y-1"><Label>{t("city")}</Label><Input value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} /></div>
              <div className="space-y-1"><Label>{t("address")}</Label><Textarea rows={2} value={addr.address} onChange={(e) => setAddr({ ...addr, address: e.target.value })} /></div>
              <div className="space-y-1"><Label>{t("postalCode")}</Label><Input dir="ltr" inputMode="numeric" maxLength={10} value={addr.postal} onChange={(e) => setAddr({ ...addr, postal: e.target.value })} /></div>
              {eta && <p className="rounded-md bg-muted p-2 text-sm">{t("eta")}: {formatMoney(eta.min, lang)} {t("to")} {formatMoney(eta.max, lang)} {t("workingDays")} <span className="block text-xs text-muted-foreground">{t("etaNote")}</span></p>}
            </div>
          )}

          <div className="space-y-2">
            <Label>{t("payment")}</Label>
            {methods?.length === 0 && <p className="text-sm text-muted-foreground">{t("noPaymentMethods")}</p>}
            <div className="grid gap-2">
              {methods?.map((m) => {
                const locked = level < m.min_kyc_level;
                return (
                  <label key={m.id} className={`${opt(payment === m.id)} ${locked ? "cursor-not-allowed opacity-50" : ""}`}>
                    <input type="radio" disabled={locked} className="accent-primary" checked={payment === m.id} onChange={() => setPayment(m.id)} />
                    <span className="flex-1">{lang === "fa" ? m.name_fa : m.name_en}
                      {locked && <span className="block text-xs text-muted-foreground">{t("needsLevel")} {t(`kycL${m.min_kyc_level}` as DictKey)}</span>}
                      {payment === m.id && m.instructions_fa && lang === "fa" && <span className="block text-xs text-muted-foreground">{m.instructions_fa}</span>}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-4">
            <span className="text-muted-foreground">{t("total")}</span>
            <span className="tabular text-xl font-extrabold">{formatMoney(Number(p.buy_price) * qty, lang)} {t("toman")}</span>
          </div>
          <p className="text-xs text-muted-foreground">{t("priceLockNote")}</p>
          <Button variant="gold" size="lg" className="w-full" disabled={busy || !p.sales_open || !payment} onClick={order}>{t("placeOrder")}</Button>
        </div>
      )}
    </main>
  );
}
