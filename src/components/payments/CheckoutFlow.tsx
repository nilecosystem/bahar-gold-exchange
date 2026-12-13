import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CreditCard, Coins, Landmark, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { CommercePrice, Consultation } from "@/components/CommercePrice";
import { GiftCardInfo } from "@/components/GiftCardInfo";
import { OrderPayment, type OrderSummary } from "@/components/payments/OrderPayment";
import { UpcomingPayMethods } from "@/components/UpcomingPayMethods";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_REFUND, DELIVERY, VALIDITY, usdBreakdown, type DeliveryMethod, type Validity } from "@/lib/digital-terms";
import { regionsQuery, tomanToRial, useProductExtras } from "@/lib/gift-cards";
import { errorText, formatMoney, useI18n, type DictKey } from "@/lib/i18n";
import { beginPayment } from "@/lib/payments.functions";
import { checkoutMethodsQuery, newPaymentKey, type CheckoutMethod } from "@/lib/payments/client";
import { paymentFee } from "@/lib/payments/rules";
import { useLivePrices } from "@/lib/prices";

type PayCategory = "usd" | "rial" | "crypto" | "other";

function classifyMethod(m: CheckoutMethod): PayCategory {
  if (m.kind === "crypto" || m.adapter === "crypto_manual" || m.region === "crypto") return "crypto";
  if (m.region === "iran") return "rial";
  if (m.region === "international" && m.adapter !== "paypal") return "usd";
  return "other";
}

const opt = (active: boolean) =>
  `flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm transition ${
    active ? "border-primary bg-primary/10 shadow-sm" : "border-border bg-surface/50 hover:border-primary/40"
  }`;

type Props = {
  sku: string;
  userId: string;
  initialQty?: number;
  initialOrderId?: string;
  wide?: boolean;
  onChangeSku?: (sku: string) => void;
};

/** Shared inline checkout component used by /buy/$sku and /checkout. */
export function CheckoutFlow({ sku, userId, initialQty = 1, initialOrderId, wide = false, onChangeSku }: Props) {
  const { t, lang } = useI18n();
  const { data: products = [] } = useLivePrices();
  const p = products.find((x) => x.sku === sku);
  const { data: methods = [] } = useQuery({ ...checkoutMethodsQuery(sku), enabled: !!sku });
  const begin = useServerFn(beginPayment);
  const [payKey, setPayKey] = useState(newPaymentKey);
  const { data: regions = [] } = useQuery(regionsQuery);
  const extras = useProductExtras()[sku];

  const [qty, setQty] = useState(initialQty);
  const [region, setRegion] = useState("");
  const [category, setCategory] = useState<PayCategory>("usd");
  const [payment, setPayment] = useState("");
  const [kyc, setKyc] = useState<{ status: string; level: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [review, setReview] = useState(false);
  const [activeOrder, setActiveOrder] = useState<OrderSummary | null>(null);

  const { data: terms } = useQuery({
    queryKey: ["terms", sku],
    enabled: !!sku,
    queryFn: async () =>
      (await supabase
        .from("products")
        .select("price_usd, validity, delivery_method, restrictions_fa, restrictions_en, refund_fa, refund_en")
        .eq("sku", sku)
        .maybeSingle()).data,
  });

  const { data: rate } = useQuery({
    queryKey: ["usd-rate"],
    queryFn: async () => Number((await supabase.from("market").select("usd_rate").limit(1).maybeSingle()).data?.usd_rate ?? 0),
  });

  useEffect(() => {
    supabase
      .from("profiles")
      .select("kyc_status, kyc_level")
      .eq("id", userId)
      .single()
      .then(({ data }) => setKyc({ status: data?.kyc_status ?? "none", level: data?.kyc_level ?? 0 }));
  }, [userId]);

  useEffect(() => {
    if (!initialOrderId) return;
    supabase
      .from("orders")
      .select("id,sku,status,payment_method,reference,amount_usd")
      .eq("id", initialOrderId)
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setActiveOrder(data);
      });
  }, [initialOrderId, userId]);

  const grouped = useMemo(() => {
    const map: Record<PayCategory, CheckoutMethod[]> = { usd: [], rial: [], crypto: [], other: [] };
    for (const m of methods) map[classifyMethod(m)].push(m);
    return map;
  }, [methods]);

  const availableCategories = useMemo(
    () => (["usd", "rial", "crypto", "other"] as const).filter((c) => grouped[c].length > 0),
    [grouped],
  );

  useEffect(() => {
    if (availableCategories.length && !availableCategories.includes(category)) {
      setCategory(availableCategories[0]);
    }
  }, [availableCategories, category]);

  useEffect(() => {
    setPayment("");
    setReview(false);
  }, [sku]);

  const level = kyc?.status === "approved" ? Math.max(1, kyc.level) : 0;
  const needsRegion = extras?.requires_region ?? false;
  const activeRegions = regions.filter((x) => x.active);
  const chosenRegion = activeRegions.find((x) => x.code === region);
  const regionName = chosenRegion ? (lang === "fa" ? chosenRegion.name_fa : chosenRegion.name_en) : "";
  const categoryMethods = grouped[category] ?? [];

  const selectCategory = (next: PayCategory) => {
    setCategory(next);
    const list = grouped[next] ?? [];
    const firstUnlocked = list.find((m) => level >= m.min_kyc_level);
    setPayment(firstUnlocked?.id ?? "");
  };

  const order = async () => {
    if (needsRegion && !chosenRegion) { toast.error(t("giftRegionRequired")); return; }
    if (!payment) { toast.error(t("choosePayment")); return; }
    setBusy(true);
    const { data: orderId, error } = await supabase.rpc("place_order", {
      _sku: sku,
      _qty: qty,
      _payment: payment,
      ...(needsRegion ? { _region: region } : {}),
    });
    if (error || !orderId) {
      setBusy(false);
      toast.error(errorText(error?.message, t));
      return;
    }
    toast.success(t("orderPlaced"));

    try {
      const r = await begin({ data: { orderId, methodId: payment, key: payKey, origin: window.location.origin } });
      if (r.kind === "redirect") {
        window.location.href = r.url;
        return;
      }
      setPayKey(newPaymentKey());
    } catch (e) {
      toast.error(errorText((e as Error).message, t));
    }

    const { data: createdOrder } = await supabase
      .from("orders")
      .select("id,sku,status,payment_method,reference,amount_usd")
      .eq("id", orderId)
      .maybeSingle();

    setBusy(false);
    if (createdOrder) {
      setActiveOrder(createdOrder);
      setReview(false);
    }
  };

  if (!p) {
    return (
      <div className={wide ? "mx-auto max-w-5xl px-4 py-10" : "mx-auto max-w-lg px-4 py-10"}>
        <div className="h-64 animate-pulse rounded-xl bg-card" />
      </div>
    );
  }

  const categoryMeta: Record<PayCategory, { label: DictKey; icon: typeof CreditCard }> = {
    usd: { label: "payGroupUsd", icon: CreditCard },
    rial: { label: "payGroupRial", icon: Landmark },
    crypto: { label: "payGroupCrypto", icon: Coins },
    other: { label: "payGroupOther", icon: ShieldCheck },
  };

  const productSidebar = (
    <div className="space-y-4">
      {onChangeSku && products.length > 1 && (
        <div className="card-panel space-y-2 p-4">
          <Label htmlFor="checkout-sku">{t("checkoutSelectProduct")}</Label>
          <select
            id="checkout-sku"
            className="w-full rounded-lg border border-input bg-surface/80 p-2.5 text-sm"
            value={sku}
            onChange={(e) => { setActiveOrder(null); onChangeSku(e.target.value); }}
            disabled={!!activeOrder}
          >
            {products.map((item) => (
              <option key={item.sku} value={item.sku}>
                {lang === "fa" ? item.name_fa : item.name_en}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="card-panel overflow-hidden p-5">
        {p.image_url && (
          <img
            src={p.image_url}
            alt={lang === "fa" ? p.name_fa : p.name_en}
            width={560}
            height={560}
            className="mb-4 aspect-square w-full rounded-xl border border-border object-cover shadow-gold"
          />
        )}
        <h1 className="text-gradient-gold text-2xl font-bold">{lang === "fa" ? p.name_fa : p.name_en}</h1>
        <CommercePrice usd={terms?.price_usd} toman={Number(p.buy_price)} />
        <GiftCardInfo extras={extras} />
        <Consultation />

        {terms?.price_usd != null && rate ? (() => {
          const b = usdBreakdown(Number(terms.price_usd), rate);
          const row = (k: DictKey, v: string) => (
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">{t(k)}</span>
              <span className="tabular">{v}</span>
            </div>
          );
          return (
            <div className="mt-4 space-y-1.5 rounded-xl border border-border bg-surface/60 p-4 text-sm">
              <p className="mb-1 font-semibold">{t("priceBreakdown")}</p>
              {row("pbUsd", `$${terms.price_usd}`)}
              {row("pbRate", `${formatMoney(rate, lang)} ${t("toman")}`)}
              {row("pbBase", `${formatMoney(b.base, lang)} ${t("toman")}`)}
              {row("pbFee", `${formatMoney(b.fee, lang)} ${t("toman")}`)}
              {row("pbTax", t("pbTaxNone"))}
              <div className="flex justify-between gap-3 border-t border-border pt-1.5 font-bold">
                <span>{t("pbFinal")}</span>
                <span className="tabular">{formatMoney(p.buy_price, lang)} {t("toman")}</span>
              </div>
            </div>
          );
        })() : null}

        {(terms?.validity || terms?.delivery_method) && (
          <div className="mt-4 space-y-2 rounded-xl border border-primary/30 bg-surface/60 p-4 text-sm">
            <p className="font-semibold">{t("productTerms")}</p>
            {terms.validity && <p><span className="text-muted-foreground">{t("validity")}: </span>{VALIDITY[terms.validity as Validity]?.[lang]}</p>}
            {terms.delivery_method && <p><span className="text-muted-foreground">{t("digitalDelivery")}: </span>{DELIVERY[terms.delivery_method as DeliveryMethod]?.[lang]}</p>}
            {(lang === "fa" ? terms.restrictions_fa : terms.restrictions_en) && (
              <p><span className="text-muted-foreground">{t("restrictions")}: </span>{lang === "fa" ? terms.restrictions_fa : terms.restrictions_en}</p>
            )}
            <p><span className="text-muted-foreground">{t("refundTerms")}: </span>{(lang === "fa" ? terms.refund_fa : terms.refund_en) || DEFAULT_REFUND[lang]}</p>
          </div>
        )}
      </div>
    </div>
  );

  const paymentPanel = activeOrder ? (
    <div className="card-panel space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">{t("checkoutStep2")}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">{t("checkoutOrderCreated")}</p>
        </div>
        <Badge variant="gold">{t(`st_${activeOrder.status}` as DictKey)}</Badge>
      </div>

      <OrderPayment order={activeOrder} />

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <Button variant="outline" size="sm" asChild>
          <Link to="/orders">{t("payViewOrders")}</Link>
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setActiveOrder(null)}>
          {t("back")}
        </Button>
      </div>
    </div>
  ) : kyc !== null && level < 1 ? (
    <div className="card-panel p-6">
      <p>{t("needKyc")}</p>
      <Button variant="gold" className="mt-4" asChild>
        <Link to="/account">{t("goKyc")}</Link>
      </Button>
    </div>
  ) : (
    <div className="card-panel space-y-5 p-5">
      <p className="text-xs font-semibold uppercase tracking-wider text-primary">{t("checkoutStep1")}</p>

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
          <select id="gift-region" className="w-full rounded-lg border border-input bg-surface/80 p-2.5 text-sm" value={region} onChange={(e) => setRegion(e.target.value)}>
            <option value="">—</option>
            {activeRegions.map((x) => <option key={x.code} value={x.code}>{lang === "fa" ? x.name_fa : x.name_en} ({x.code})</option>)}
          </select>
          <p className="text-xs text-muted-foreground">{t("giftRegionWarn")}</p>
          <p className="text-xs">
            <span className="text-muted-foreground">{t("giftSamePrice")}: </span>
            <span className="tabular">{formatMoney(Number(p.buy_price), lang)} {t("toman")} · {t("giftRialEq")}: {formatMoney(tomanToRial(Number(p.buy_price)), lang)} {t("rialUnit")}</span>
          </p>
        </div>
      )}

      <div className="space-y-1">
        <Label>{t("deliveryMethod")}</Label>
        <p className="rounded-lg border border-border bg-surface/50 p-3 text-sm">{t("digitalOnlyDelivery")}</p>
      </div>

      <div className="space-y-3">
        <Label>{t("payment")}</Label>
        {methods.length === 0 && <p className="text-sm text-muted-foreground">{t("noPaymentMethods")}</p>}

        {availableCategories.length > 0 && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="tablist">
            {availableCategories.map((cat) => {
              const Icon = categoryMeta[cat].icon;
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectCategory(cat)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                    active
                      ? "border-primary bg-gold-soft text-primary shadow-sm"
                      : "border-border bg-surface/50 text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  }`}
                >
                  <Icon className="size-3.5 shrink-0" />
                  <span>{t(categoryMeta[cat].label)}</span>
                </button>
              );
            })}
          </div>
        )}

        {category === "crypto" && categoryMethods.length > 0 && (
          <p className="text-xs font-medium text-muted-foreground">{t("paySelectNetwork")}:</p>
        )}

        <div className="grid gap-2.5">
          {categoryMethods.map((m) => {
            const locked = level < m.min_kyc_level;
            const instr = lang === "fa" ? m.instructions_fa : m.instructions_en;
            const desc = lang === "fa" ? m.description_fa : m.description_en;
            return (
              <label key={m.id} className={`${opt(payment === m.id)} ${locked ? "cursor-not-allowed opacity-50" : ""}`}>
                <input
                  type="radio"
                  disabled={locked}
                  className="mt-0.5 accent-primary"
                  checked={payment === m.id}
                  onChange={() => setPayment(m.id)}
                />
                <span className="min-w-0 flex-1 space-y-1">
                  <span className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                    <span>{lang === "fa" ? m.name_fa : m.name_en}</span>
                    {m.network && (
                      <Badge variant="electric" dir="ltr">{m.asset} · {m.network}</Badge>
                    )}
                  </span>
                  {locked && <span className="block text-xs text-muted-foreground">{t("needsLevel")} {t(`kycL${m.min_kyc_level}` as DictKey)}</span>}
                  {payment === m.id && desc && <span className="block text-xs text-muted-foreground">{desc}</span>}
                  {payment === m.id && instr && (
                    <span className="mt-1 block break-all rounded-lg border border-border/80 bg-background/70 p-2 font-mono text-[11px] text-foreground" dir="ltr">
                      {instr}
                    </span>
                  )}
                  {payment === m.id && (Number(m.fee_percent) > 0 || Number(m.fee_fixed_usd) > 0) && terms?.price_usd != null && (
                    <span className="block text-xs text-primary">
                      {t("payFee")}: ${paymentFee(Number(terms.price_usd) * qty, Number(m.fee_percent), Number(m.fee_fixed_usd)).fee.toFixed(2)}
                    </span>
                  )}
                  {payment === m.id && !m.is_live && <span className="mt-1 block rounded-md bg-muted p-2 text-xs">{t("payTestOnly")}</span>}
                </span>
              </label>
            );
          })}
        </div>
        <UpcomingPayMethods />
      </div>

      <div className="flex items-center justify-between border-t border-border pt-4">
        <span className="text-muted-foreground">{t("total")}</span>
        <span className="tabular text-xl font-extrabold text-primary">{formatMoney(Number(p.buy_price) * qty, lang)} {t("toman")}</span>
      </div>
      <p className="text-xs text-muted-foreground">{t("priceLockNote")}</p>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1 accent-primary" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
        <span>{t("agreeRules")} — <Link to="/rules" className="text-primary underline">{t("readRules")}</Link></span>
      </label>

      <Button
        variant="gold"
        size="lg"
        className="w-full"
        disabled={busy || !p.sales_open || !payment || !agreed || (needsRegion && !chosenRegion)}
        onClick={() => setReview(true)}
      >
        {t("reviewOrder")}
      </Button>

      {review && (() => {
        const m = methods.find((x) => x.id === payment);
        const row = (k: DictKey, v: string) => (
          <div className="flex justify-between gap-3">
            <span className="text-muted-foreground">{t(k)}</span>
            <span className="text-end">{v}</span>
          </div>
        );
        return (
          <div role="dialog" aria-label={t("reviewTitle")} className="space-y-2.5 rounded-xl border border-primary/50 bg-background/90 p-4 text-sm">
            <p className="font-bold text-primary">{t("reviewTitle")}</p>
            {row("product", lang === "fa" ? p.name_fa : p.name_en)}
            {row("quantity", formatMoney(qty, lang))}
            {needsRegion && row("giftRegion", `${regionName} (${region})`)}
            {row("deliveryMethod", t("deliveryDigital"))}
            {row("payment", m ? (lang === "fa" ? m.name_fa : m.name_en) : "—")}
            {row("total", `${formatMoney(Number(p.buy_price) * qty, lang)} ${t("toman")}`)}
            <p className="rounded-lg bg-muted p-2.5 text-xs">{m?.adapter === "paypal" ? t("payPaypalGo") : t("payTxidNote")}</p>
            <div className="flex gap-2 pt-1">
              <Button variant="gold" className="flex-1" disabled={busy} onClick={order}>{t("confirmOrder")}</Button>
              <Button variant="outline" onClick={() => setReview(false)}>{t("back")}</Button>
            </div>
          </div>
        );
      })()}
    </div>
  );

  if (wide) {
    return (
      <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr] lg:items-start">
        {productSidebar}
        {paymentPanel}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {productSidebar}
      {paymentPanel}
    </div>
  );
}
