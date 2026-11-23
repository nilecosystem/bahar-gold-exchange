import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { storePageHead } from "@/lib/page-head";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { UpcomingPayMethods } from "@/components/UpcomingPayMethods";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { errorText, formatMoney, useI18n, type DictKey } from "@/lib/i18n";
import { useLivePrices } from "@/lib/prices";
import { DEFAULT_REFUND, DELIVERY, VALIDITY, usdBreakdown, type DeliveryMethod, type Validity } from "@/lib/digital-terms";
import { CommercePrice, Consultation } from '@/components/CommercePrice';
import { GiftCardInfo } from '@/components/GiftCardInfo';
import { regionsQuery, tomanToRial, useProductExtras } from '@/lib/gift-cards';

export const Route = createFileRoute("/_authenticated/buy/$sku")({
  staticData: { sitemap: false },
  head: () => storePageHead("Checkout", "Choose the region, quantity and payment method for your digital product and review the price breakdown before ordering."),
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
  const { data: regions = [] } = useQuery(regionsQuery);
  const extras = useProductExtras()[sku];
  const { qty: initialQty } = Route.useSearch();
  const [qty, setQty] = useState(initialQty ?? 1);
  const [region, setRegion] = useState("");
  const [payment, setPayment] = useState("");
  const [kyc, setKyc] = useState<{ status: string; level: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [review, setReview] = useState(false);
  const { data: terms } = useQuery({ queryKey: ["terms", sku], queryFn: async () => (await supabase.from("products").select("price_usd, validity, delivery_method, restrictions_fa, restrictions_en, refund_fa, refund_en").eq("sku", sku).maybeSingle()).data });
  const { data: rate } = useQuery({ queryKey: ["usd-rate"], queryFn: async () => Number((await supabase.from("market").select("usd_rate").limit(1).maybeSingle()).data?.usd_rate ?? 0) });

  useEffect(() => {
    supabase.from("profiles").select("kyc_status, kyc_level").eq("id", user.id).single()
      .then(({ data }) => setKyc({ status: data?.kyc_status ?? "none", level: data?.kyc_level ?? 0 }));
  }, [user.id]);

  const level = kyc?.status === "approved" ? Math.max(1, kyc.level) : 0;
  const needsRegion = extras?.requires_region ?? false;
  const activeRegions = regions.filter((x) => x.active);
  const chosenRegion = activeRegions.find((x) => x.code === region);
  const regionName = chosenRegion ? (lang === "fa" ? chosenRegion.name_fa : chosenRegion.name_en) : "";

  const order = async () => {
    if (needsRegion && !chosenRegion) { toast.error(t("giftRegionRequired")); return; }
    if (!payment) { toast.error(t("choosePayment")); return; }
    setBusy(true);
    const { error } = await supabase.rpc("place_order", {
      _sku: sku, _qty: qty, _payment: payment, ...(needsRegion ? { _region: region } : {}),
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
      <CommercePrice usd={terms?.price_usd} toman={Number(p.buy_price)}/><GiftCardInfo extras={extras} /><Consultation/>
      {terms?.price_usd != null && rate ? (() => {
        const b = usdBreakdown(Number(terms.price_usd), rate);
        const row = (k: DictKey, v: string) => <div className="flex justify-between gap-3"><span className="text-muted-foreground">{t(k)}</span><span className="tabular">{v}</span></div>;
        return (
          <div className="mt-4 space-y-1 rounded-xl border border-border bg-card/90 p-4 text-sm">
            <p className="mb-1 font-semibold">{t("priceBreakdown")}</p>
            {row("pbUsd", `$${terms.price_usd}`)}
            {row("pbRate", `${formatMoney(rate, lang)} ${t("toman")}`)}
            {row("pbBase", `${formatMoney(b.base, lang)} ${t("toman")}`)}
            {row("pbFee", `${formatMoney(b.fee, lang)} ${t("toman")}`)}
            {row("pbTax", t("pbTaxNone"))}
            <div className="flex justify-between gap-3 border-t border-border pt-1 font-bold"><span>{t("pbFinal")}</span><span className="tabular">{formatMoney(p.buy_price, lang)} {t("toman")}</span></div>
          </div>
        );
      })() : null}
      {(terms?.validity || terms?.delivery_method) && (
        <div className="mt-4 space-y-2 rounded-xl border border-primary/30 bg-card/90 p-4 text-sm">
          <p className="font-semibold">{t("productTerms")}</p>
          {terms.validity && <p><span className="text-muted-foreground">{t("validity")}: </span>{VALIDITY[terms.validity as Validity]?.[lang]}</p>}
          {terms.delivery_method && <p><span className="text-muted-foreground">{t("digitalDelivery")}: </span>{DELIVERY[terms.delivery_method as DeliveryMethod]?.[lang]}</p>}
          {(lang === "fa" ? terms.restrictions_fa : terms.restrictions_en) && <p><span className="text-muted-foreground">{t("restrictions")}: </span>{lang === "fa" ? terms.restrictions_fa : terms.restrictions_en}</p>}
          <p><span className="text-muted-foreground">{t("refundTerms")}: </span>{(lang === "fa" ? terms.refund_fa : terms.refund_en) || DEFAULT_REFUND[lang]}</p>
        </div>
      )}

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

          {needsRegion && (
            <div className="space-y-2">
              <Label htmlFor="gift-region">{t("giftChooseRegion")}</Label>
              <select id="gift-region" className="w-full rounded-md border border-input bg-background p-2 text-sm" value={region} onChange={(e) => setRegion(e.target.value)}>
                <option value="">—</option>
                {activeRegions.map((x) => <option key={x.code} value={x.code}>{lang === "fa" ? x.name_fa : x.name_en} ({x.code})</option>)}
              </select>
              <p className="text-xs text-muted-foreground">{t("giftRegionWarn")}</p>
              <p className="text-xs"><span className="text-muted-foreground">{t("giftSamePrice")}: </span><span className="tabular">{formatMoney(Number(p.buy_price), lang)} {t("toman")} · {t("giftRialEq")}: {formatMoney(tomanToRial(Number(p.buy_price)), lang)} {t("rialUnit")}</span></p>
            </div>
          )}

          <div className="space-y-1">
            <Label>{t("deliveryMethod")}</Label>
            <p className="rounded-md border border-border p-3 text-sm">{t("digitalOnlyDelivery")}</p>
          </div>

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
                      {payment===m.id&&lang==='en'&&m.instructions_en&&<span className="block text-xs text-muted-foreground">{m.instructions_en}</span>}
                      {payment===m.id&&m.recipient_card&&<span className="block break-all text-xs" dir="ltr">{m.recipient_card} · {m.recipient_name}</span>}
                      {payment === m.id && m.wallet_address && (
                        <span className="mt-2 block rounded-md border border-primary/30 bg-primary/5 p-2 text-xs">
                          <span className="mb-1 flex items-center gap-2 font-semibold text-primary">
                            {m.asset && <span dir="ltr">{m.asset}</span>}
                            {m.network && <span className="text-muted-foreground" dir="ltr">({m.network})</span>}
                          </span>
                          <span className="block break-all font-mono" dir="ltr">{m.wallet_address}</span>
                          <span className="mt-1 block text-muted-foreground">{t("pmWalletNote")}</span>
                          <button
                            type="button"
                            className="mt-1 text-primary underline"
                            onClick={(e) => { e.preventDefault(); navigator.clipboard.writeText(m.wallet_address ?? ""); toast.success(t("copied")); }}
                          >
                            {t("copy")}
                          </button>
                        </span>
                      )}
                    </span>
                  </label>
                );
              })}
            </div>
            <UpcomingPayMethods />
          </div>

          <div className="flex items-center justify-between border-t border-border pt-4">
            <span className="text-muted-foreground">{t("total")}</span>
            <span className="tabular text-xl font-extrabold">{formatMoney(Number(p.buy_price) * qty, lang)} {t("toman")}</span>
          </div>
          <p className="text-xs text-muted-foreground">{t("priceLockNote")}</p>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 accent-primary" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} /><span>{t("agreeRules")} — <Link to="/rules" className="text-primary underline">{t("readRules")}</Link></span></label>
          <Button variant="gold" size="lg" className="w-full" disabled={busy || !p.sales_open || !payment || !agreed || (needsRegion && !chosenRegion)} onClick={() => setReview(true)}>{t("reviewOrder")}</Button>
          {review && (() => {
            const m = methods?.find((x) => x.id === payment);
            const row = (k: DictKey, v: string) => <div className="flex justify-between gap-3"><span className="text-muted-foreground">{t(k)}</span><span className="text-end">{v}</span></div>;
            return (
              <div role="dialog" aria-label={t("reviewTitle")} className="space-y-2 rounded-xl border border-primary/50 bg-background p-4 text-sm">
                <p className="font-bold text-primary">{t("reviewTitle")}</p>
                {row("product", lang === "fa" ? p.name_fa : p.name_en)}
                {row("quantity", formatMoney(qty, lang))}
                {needsRegion && row("giftRegion", `${regionName} (${region})`)}
                {row("deliveryMethod", t("deliveryDigital"))}
                {row("payment", m ? (lang === "fa" ? m.name_fa : m.name_en) : "—")}
                {row("total", `${formatMoney(Number(p.buy_price) * qty, lang)} ${t("toman")}`)}
                <p className="rounded-md bg-muted p-2 text-xs">{m?.currency === "IRR" ? t("bankRedirectNote") : t("manualPayNote")}</p>
                <div className="flex gap-2 pt-1">
                  <Button variant="gold" className="flex-1" disabled={busy} onClick={order}>{t("confirmOrder")}</Button>
                  <Button variant="outline" onClick={() => setReview(false)}>{t("back")}</Button>
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </main>
  );
}
