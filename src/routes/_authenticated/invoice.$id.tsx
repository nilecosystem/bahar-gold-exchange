import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { storePageHead } from "@/lib/page-head";
import { formatDate, formatMoney, useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/invoice/$id")({
  staticData: { sitemap: false },
  head: () => storePageHead("Invoice", "Official invoice for your NileEcosystem.com order."),
  component: Invoice,
});

function Invoice() {
  const { id } = Route.useParams();
  const { t, lang } = useI18n();
  const { data: inv, isLoading } = useQuery({
    queryKey: ["invoice", id],
    queryFn: async () =>
      (await supabase.from("invoices").select("*, orders(*, products(name_fa,name_en,weight_g,fineness))").eq("id", id).maybeSingle()).data,
  });
  if (isLoading) return <main className="mx-auto max-w-2xl px-4 py-10"><div className="h-96 animate-pulse rounded-xl bg-card" /></main>;
  if (!inv?.orders) return <main className="mx-auto max-w-2xl px-4 py-10 text-muted-foreground">{t("nothing")}</main>;
  const o = inv.orders;
  const name = lang === "fa" ? o.products?.name_fa : o.products?.name_en;
  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-4 flex justify-end print:hidden">
        <Button variant="gold" onClick={() => window.print()}><Printer className="size-4" />{t("printInvoice")}</Button>
      </div>
      <article className="invoice-sheet rounded-xl border border-border bg-card p-6">
        <header className="flex items-start justify-between border-b border-border pb-4">
          <div>
            <h1 className="text-2xl font-extrabold text-primary">{t("brand")}</h1>
            <p className="text-sm text-muted-foreground">{t("officialInvoice")}</p>
          </div>
          <dl className="text-sm">
            <div><dt className="inline text-muted-foreground">{t("invoiceNo")}: </dt><dd className="inline font-bold" dir="ltr">{inv.number}</dd></div>
            <div><dt className="inline text-muted-foreground">{t("invoiceDate")}: </dt><dd className="inline">{formatDate(inv.issued_at, lang)}</dd></div>
          </dl>
        </header>
        <section className="grid gap-1 border-b border-border py-4 text-sm sm:grid-cols-2">
          <p><span className="text-muted-foreground">{t("buyer")}: </span>{inv.buyer_name}</p>
          <p><span className="text-muted-foreground">{t("nationalId")}: </span><span dir="ltr">{inv.buyer_national_id}</span></p>
          <p><span className="text-muted-foreground">{t("mobile")}: </span><span dir="ltr">{inv.buyer_mobile}</span></p>
          <p><span className="text-muted-foreground">{t("deliveryMethod")}: </span>{o.delivery_method === "post" ? `${t("deliveryPost")} – ${o.province}، ${o.city}` : t("deliveryPickup")}</p>
        </section>
        <table className="mt-4 w-full text-sm">
          <thead className="text-muted-foreground"><tr className="border-b border-border"><th className="p-2 text-start">{t("item")}</th><th className="p-2">{t("quantity")}</th><th className="p-2">{t("unitPrice")}</th><th className="p-2">{t("total")}</th></tr></thead>
          <tbody><tr className="border-b border-border">
            <td className="p-2">{name}<span className="block text-xs text-muted-foreground">{Number(o.products?.weight_g)} g · {Number(o.products?.fineness) * 1000}</span></td>
            <td className="tabular p-2 text-center">{formatMoney(o.qty, lang)}</td>
            <td className="tabular p-2 text-center">{formatMoney(o.unit_price, lang)}</td>
            <td className="tabular p-2 text-center font-bold">{formatMoney(o.total, lang)}</td>
          </tr></tbody>
        </table>
        <p className="mt-4 text-end text-lg font-extrabold">{t("total")}: <span className="tabular text-primary">{formatMoney(o.total, lang)}</span> {t("toman")}</p>
        <p className="mt-6 text-xs text-muted-foreground">{t("invoiceFooter")}</p>
      </article>
    </main>
  );
}
