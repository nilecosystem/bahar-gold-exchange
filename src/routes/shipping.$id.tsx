import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Clock, Plane, Wallet } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatMoney, useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/shipping/$id")({
  head: () => ({
    meta: [
      { title: "جزئیات ارسال بین‌المللی | NileEcosystem.com" },
      { name: "description", content: "زمان تقریبی و هزینهٔ ارسال NileEcosystem.com به هر کشور مقصد." },
      { property: "og:title", content: "جزئیات ارسال بین‌المللی | NileEcosystem.com" },
      { property: "og:description", content: "زمان تقریبی و هزینهٔ ارسال به هر کشور." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ShippingDetail,
});

function ShippingDetail() {
  const { id } = Route.useParams();
  const { t, lang } = useI18n();
  const { data: r, isLoading } = useQuery({
    queryKey: ["shipping_rate", id],
    queryFn: async () => (await supabase.from("shipping_rates").select("*").eq("id", id).maybeSingle()).data,
  });
  const note = r ? (lang === "fa" ? r.note_fa : r.note_en || r.note_fa) : null;
  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <Link to="/" hash="shipping" className="inline-flex items-center gap-1 text-sm text-primary"><ArrowRight className="size-4 ltr:rotate-180" />{t("shipTitle")}</Link>
      {isLoading ? null : !r ? <p className="mt-6 text-muted-foreground">{t("shipNotFound")}</p> : (
        <div className="mt-4 space-y-4 rounded-xl border border-border bg-card/85 p-6">
          <h1 className="flex items-center gap-3 text-2xl font-bold"><Plane className="size-6 text-primary" />{lang === "fa" ? r.country_fa : r.country_en}</h1>
          <p className="text-sm text-muted-foreground">{t(r.direction === "import" ? "shipInTitle" : "shipOutTitle")}</p>
          <p className="flex items-center gap-2"><Clock className="size-4 text-primary" />{t("shipEta")}: {r.eta_min}–{r.eta_max} {t("days")}</p>
          <p className="flex items-center gap-2"><Wallet className="size-4 text-primary" />{t("shipCost")}: {r.cost_toman != null ? `${formatMoney(Number(r.cost_toman), lang)} ${t("toman")}` : t("shipCostAsk")}</p>
          {note && <p className="whitespace-pre-line text-sm leading-7">{note}</p>}
          <p className="text-xs text-muted-foreground">{t("shipNote")} <Link to="/support" className="text-primary underline">{t("shipAsk")}</Link></p>
        </div>
      )}
    </main>
  );
}
