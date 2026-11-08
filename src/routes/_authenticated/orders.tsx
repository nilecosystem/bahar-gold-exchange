import { createFileRoute, Link } from "@tanstack/react-router";
import { storePageHead } from "@/lib/page-head";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { formatDate, formatMoney, useI18n, type DictKey } from "@/lib/i18n";
import { BRANCHES } from "@/lib/prices";

export const Route = createFileRoute("/_authenticated/orders")({
  head: () => storePageHead("سفارش‌های من", "پیگیری سفارش سکه، وضعیت پرداخت و تحویل حضوری در NilUSDT(NUshop)."),
  component: Orders,
});

function Orders() {
  const { t, lang } = useI18n();
  const { user } = Route.useRouteContext();
  const { data } = useQuery({
    queryKey: ["my-orders", user.id],
    queryFn: async () => (await supabase.from("orders").select("*, products(name_fa,name_en), invoices(id)").eq("user_id", user.id).order("created_at", { ascending: false })).data ?? [],
  });

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-bold">{t("navOrders")}</h1>
      {data?.length === 0 && <p className="text-muted-foreground">{t("noOrders")}</p>}
      <div className="space-y-4">
        {data?.map((o) => {
          const b = BRANCHES.find((x) => x.id === o.branch);
          const showCode = o.status === "paid" || o.status === "ready";
          return (
            <article key={o.id} className="rounded-xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold">{formatMoney(o.qty, lang)} × {lang === "fa" ? o.products?.name_fa : o.products?.name_en}</h2>
                <Badge variant={o.status === "handed_over" ? "default" : "secondary"}>{t(`st_${o.status}` as DictKey)}</Badge>
              </div>
              <p className="tabular mt-2 text-lg font-bold text-primary">{formatMoney(o.total, lang)} {t("toman")}</p>
              <p className="mt-1 text-xs text-muted-foreground">{o.delivery_method === "post"
                ? `${t("deliveryPost")} · ${o.province} – ${o.city} · ${t("eta")}: ${formatMoney(o.eta_min, lang)}–${formatMoney(o.eta_max, lang)} ${t("days")}`
                : b ? (lang === "fa" ? b.fa : b.en) : o.branch} · {formatDate(o.created_at, lang)}</p>
              {o.invoices?.id && <Link to="/invoice/$id" params={{ id: o.invoices.id }} className="mt-2 inline-block text-sm text-primary underline">{t("viewInvoice")}</Link>}
              {o.status === "pending_payment" && <p className="mt-3 text-xs text-muted-foreground">{t("paymentNote")}</p>}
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
