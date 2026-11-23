import { createFileRoute, Link } from "@tanstack/react-router";
import { storePageHead } from "@/lib/page-head";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { startPayment } from "@/lib/payment.functions";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { formatDate, formatMoney, useI18n, type DictKey } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/orders")({
  staticData: { sitemap: false },
  head: () => storePageHead("My Orders", "Track your digital product orders, payment status, delivery and invoices on NileEcosystem.com."),
  component: Orders,
});

function Orders() {
  const { t, lang } = useI18n();
  const { user } = Route.useRouteContext();
  const { data } = useQuery({
    queryKey: ["my-orders", user.id],
    refetchOnMount: "always",
    queryFn: async () => (await supabase.from("orders").select("*, products(name_fa,name_en), invoices(id)").eq("user_id", user.id).order("created_at", { ascending: false })).data ?? [],
  });

  const pay = useServerFn(startPayment);
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("pay");
    if (p === "ok") toast.success(t("payOk"));
    if (p === "failed") toast.error(t("payFailed"));
  }, [t]);
  const goPay = async (id: string) => {
    setBusy(id);
    try {
      const r = await pay({ data: { orderId: id, origin: window.location.origin } });
      window.location.href = r.url;
    } catch (e) {
      setBusy(null);
      toast.error(String((e as Error).message).includes("no_gateway") ? t("payNoGateway") : t("payFailed"));
    }
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2"><h1 className="text-2xl font-bold">{t("navOrders")}</h1><Link to="/my-presale" className="text-sm text-primary underline">{t("slMyOrders")}</Link></div>
      {data?.length === 0 && <p className="text-muted-foreground">{t("noOrders")}</p>}
      <div className="space-y-4">
        {data?.map((o) => {
          const digital = o.delivery_method === "digital";
          const showCode = !digital && (o.status === "paid" || o.status === "ready");
          return (
            <article key={o.id} className="rounded-xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold">{formatMoney(o.qty, lang)} × {lang === "fa" ? o.products?.name_fa : o.products?.name_en}</h2>
                <Badge variant={o.status === "handed_over" ? "default" : "secondary"}>{t(`st_${o.status}` as DictKey)}</Badge>
              </div>
              <p className="tabular mt-2 text-lg font-bold text-primary">{formatMoney(o.total, lang)} {t("toman")}</p>
              <p className="mt-1 text-xs text-muted-foreground">{digital
                ? `${t("deliveryDigital")}${o.region ? ` · ${t("giftRegion")}: ${o.region}` : ""}`
                : o.delivery_method === "post"
                ? `${t("deliveryPost")} · ${o.province} – ${o.city}`
                : o.branch} · {formatDate(o.created_at, lang)}</p>
              {o.invoices?.id && <Link to="/invoice/$id" params={{ id: o.invoices.id }} className="mt-2 inline-block text-sm text-primary underline">{t("viewInvoice")}</Link>}
              {o.tracking_code && <p className="mt-2 text-xs">{t("trackingCode")}: <b dir="ltr">{o.tracking_code}</b></p>}
              <Track status={o.status} invoiced={!!o.invoices?.id} digital={digital} />
              {o.paid_amount != null && <p className="mt-2 text-xs text-muted-foreground">{t("paidAmount")}: <b className="text-foreground">{formatMoney(o.paid_amount, lang)} {t("toman")}</b>{o.pay_ref && <> · {t("payRef")}: <span dir="ltr">{o.pay_ref}</span></>}</p>}
              {o.status === "pending_payment" && (
                <div className="mt-3 space-y-2">
                  <Button variant="gold" className="w-full" disabled={busy === o.id} onClick={() => goPay(o.id)}>{t("payOnline")}</Button>
                  <p className="text-xs text-muted-foreground">{t("paymentNote")}</p>
                </div>
              )}
              {showCode && (
                <div className="mt-4 rounded-lg border border-primary/50 p-4 text-center">
                  <p className="text-xs text-muted-foreground">{t("pickupCode")}</p>
                  <p dir="ltr" className="tabular text-3xl font-extrabold tracking-[0.3em] text-primary">{o.pickup_code}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{t("pickupCodeHelp")}</p>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </main>
  );
}

function Track({ status, invoiced, digital }: { status: string; invoiced: boolean; digital: boolean }) {
  const { t } = useI18n();
  if (status === "cancelled") return null;
  const paid = status !== "pending_payment";
  const steps: [DictKey, boolean][] = [
    ["trackOrdered", true],
    ["trackPaid", paid],
    ["trackInvoice", invoiced],
    ...(digital ? [] : [["trackReady", status === "ready" || status === "handed_over"] as [DictKey, boolean]]),
    ["trackDone", status === "handed_over"],
  ];
  return (
    <ol className="mt-4 flex items-start justify-between gap-1">
      {steps.map(([k, done], i) => (
        <li key={k} className="flex flex-1 flex-col items-center text-center">
          <span className={`flex h-7 w-7 items-center justify-center rounded-full border text-xs font-bold ${done ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}>{done ? "✓" : i + 1}</span>
          <span className={`mt-1 text-[10px] leading-tight ${done ? "text-foreground" : "text-muted-foreground"}`}>{t(k)}</span>
        </li>
      ))}
    </ol>
  );
}
