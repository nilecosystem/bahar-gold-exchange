import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { storePageHead } from "@/lib/page-head";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { errorText, formatMoney, useI18n } from "@/lib/i18n";
import { BRANCHES, useLivePrices } from "@/lib/prices";

export const Route = createFileRoute("/_authenticated/buy/$sku")({
  head: () => storePageHead("خرید سکه", "انتخاب تعداد سکه و شعبه تحویل و ثبت سفارش با قیمت فروشگاه سکه بهار."),
  component: Buy,
});

function Buy() {
  const { sku } = Route.useParams();
  const { user } = Route.useRouteContext();
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const { data } = useLivePrices();
  const p = data?.find((x) => x.sku === sku);
  const [qty, setQty] = useState(1);
  const [branch, setBranch] = useState(BRANCHES[0]!.id);
  const [kyc, setKyc] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.from("profiles").select("kyc_status").eq("id", user.id).single().then(({ data }) => setKyc(data?.kyc_status ?? "none"));
  }, [user.id]);

  const order = async () => {
    setBusy(true);
    const { error } = await supabase.rpc("place_order", { _sku: sku, _qty: qty, _branch: branch });
    setBusy(false);
    if (error) { toast.error(errorText(error.message, t)); return; }
    toast.success(t("orderPlaced"));
    navigate({ to: "/orders" });
  };

  if (!p) return <main className="mx-auto max-w-lg px-4 py-10"><div className="h-64 animate-pulse rounded-xl bg-card" /></main>;

  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      <h1 className="text-2xl font-bold">{lang === "fa" ? p.name_fa : p.name_en}</h1>
      <p className="tabular mt-2 text-3xl font-extrabold text-primary">{formatMoney(p.buy_price, lang)} <span className="text-base">{t("toman")}</span></p>

      {kyc !== null && kyc !== "approved" ? (
        <div className="mt-6 rounded-xl border border-primary/40 bg-card p-5">
          <p>{t("needKyc")}</p>
          <Button variant="gold" className="mt-4" asChild><Link to="/account">{t("goKyc")}</Link></Button>
        </div>
      ) : (
        <div className="mt-6 space-y-5 rounded-xl border border-border bg-card p-5">
          <div className="space-y-2">
            <Label>{t("quantity")}</Label>
            <div className="flex items-center gap-3">
              <Button variant="outline" size="icon" onClick={() => setQty(Math.max(1, qty - 1))}>−</Button>
              <span className="tabular w-8 text-center text-lg font-bold">{formatMoney(qty, lang)}</span>
              <Button variant="outline" size="icon" onClick={() => setQty(Math.min(10, p.stock, qty + 1))}>+</Button>
            </div>
          </div>
          <div className="space-y-2">
            <Label>{t("branch")}</Label>
            <div className="grid gap-2">
              {BRANCHES.map((b) => (
                <label key={b.id} className={`flex cursor-pointer items-center gap-2 rounded-md border p-3 text-sm ${branch === b.id ? "border-primary" : "border-border"}`}>
                  <input type="radio" name="branch" checked={branch === b.id} onChange={() => setBranch(b.id)} className="accent-primary" />
                  {lang === "fa" ? b.fa : b.en}
                </label>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-border pt-4">
            <span className="text-muted-foreground">{t("total")}</span>
            <span className="tabular text-xl font-extrabold">{formatMoney(Number(p.buy_price) * qty, lang)} {t("toman")}</span>
          </div>
          <p className="text-xs text-muted-foreground">{t("priceLockNote")} {t("paymentNote")}</p>
          <Button variant="gold" size="lg" className="w-full" disabled={busy || !p.sales_open} onClick={order}>{t("placeOrder")}</Button>
        </div>
      )}
    </main>
  );
}
