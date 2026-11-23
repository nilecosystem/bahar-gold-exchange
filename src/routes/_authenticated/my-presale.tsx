import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, FlaskConical } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { formatDate, useI18n } from "@/lib/i18n";
import { pick } from "@/lib/landing";
import { tokenSlug } from "@/lib/tokens";
import { formatAmount, myPresaleOrdersQuery, presaleErrorKey, type MyPresaleOrder } from "@/lib/presale";
import { ConfirmAction, StatusBadge, usePresaleRefresh } from "@/components/presale/shared";

export const Route = createFileRoute("/_authenticated/my-presale")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "My Token Sale Orders | NILE Ecosystem" }, { name: "description", content: "Your token sale orders, payment instructions, verification status and internal allocation records." },
    { property: "og:title", content: "My Token Sale Orders | NILE Ecosystem" }, { property: "og:description", content: "Track token sale orders, verification and allocations." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] }),
  component: MyPresale,
});

function MyPresale() {
  const { t } = useI18n();
  const { data = [], isFetched } = useQuery(myPresaleOrdersQuery);
  return (
    <main className="mx-auto max-w-3xl space-y-4 px-4 py-10">
      <h1 className="text-2xl font-bold">{t("slMyOrders")}</h1>
      <p className="text-sm text-muted-foreground">{t("slMyOrdersHint")}</p>
      {isFetched && data.length === 0 && <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted-foreground">{t("slNoMyOrders")} <Link to="/presale" className="text-primary underline">{t("slPublicCampaigns")}</Link></p>}
      {data.map((o) => <OrderCard key={o.id} o={o} />)}
    </main>
  );
}

function OrderCard({ o }: { o: MyPresaleOrder }) {
  const { t, lang } = useI18n();
  const refresh = usePresaleRefresh();
  const [ref, setRef] = useState("");
  const pending = o.status === "pending_payment" && new Date(o.expires_at) > new Date();
  const submitRef = async () => {
    const { error } = await supabase.rpc("presale_submit_reference", { _order: o.id, _reference: ref.trim() });
    if (error) { toast.error(t(presaleErrorKey(error.message))); return; }
    toast.success(t("slRefSubmitted")); setRef(""); refresh();
  };
  return (
    <article className="space-y-3 rounded-xl border border-border bg-card p-4 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <b className="font-mono" dir="ltr">#{o.order_no}</b>
        <Link to="/presale/$symbol/$campaign" params={{ symbol: tokenSlug(o.symbol), campaign: o.campaign_slug }} className="text-primary underline">{pick(lang, o.campaign_title_fa, o.campaign_title_en)}</Link>
        <span className="text-muted-foreground">#{o.phase_no} {pick(lang, o.phase_name_fa, o.phase_name_en)}</span>
        {o.sandbox && <Badge variant="secondary"><FlaskConical className="size-3" />{t("slSandbox")}</Badge>}
        <span className="ms-auto flex gap-1"><StatusBadge status={o.status} prefix="slOs_" /><StatusBadge status={o.verification_status} prefix="slVs_" /></span>
      </div>
      <p dir="ltr" className="text-base font-semibold">{formatAmount(o.token_qty, lang, 18)} {o.symbol} × {formatAmount(o.unit_price, lang, 18)} = {formatAmount(o.total_amount, lang, 18)} {o.price_currency}</p>
      <p className="text-xs text-muted-foreground">{formatDate(o.created_at, lang)}{o.status === "pending_payment" && ` · ${t("slExpires")} ${formatDate(o.expires_at, lang)}`}</p>
      {pending && (
        <div className="space-y-2 rounded-lg border border-primary/40 p-3">
          <p className="font-semibold">{t("slPayInstructions")}: {lang === "fa" ? o.method.name_fa : o.method.name_en}{o.method.network && <span dir="ltr"> · {o.method.network}</span>}</p>
          <p>{t("slPayExactly")} <b dir="ltr">{formatAmount(o.total_amount, lang, 18)} {o.price_currency}</b></p>
          {o.method.wallet_address ? (
            <p className="flex flex-wrap items-center gap-2"><span dir="ltr" className="break-all font-mono">{o.method.wallet_address}</span>
              <Button size="sm" variant="ghost" onClick={async () => { await navigator.clipboard.writeText(o.method.wallet_address!); toast.success(t("copied")); }}><Copy />{t("copy")}</Button></p>
          ) : <p className="text-muted-foreground">{t("slNoWallet")}</p>}
          {(o.method.instructions_en || o.method.instructions_fa) && <p className="whitespace-pre-line text-muted-foreground">{pick(lang, o.method.instructions_fa, o.method.instructions_en)}</p>}
          <div className="flex gap-2">
            <Input dir="ltr" value={ref} onChange={(e) => setRef(e.target.value)} placeholder={t("slYourReference")} aria-label={t("slYourReference")} />
            <Button variant="gold" disabled={ref.trim().length < 4} onClick={submitRef}>{t("slSubmitRef")}</Button>
          </div>
          <p className="text-xs text-muted-foreground">{t("slRefNotProof")}</p>
          <ConfirmAction destructive title={t("slCancelOrder")} onConfirm={async () => {
            const { error } = await supabase.rpc("presale_cancel_order", { _order: o.id });
            if (error) { toast.error(t(presaleErrorKey(error.message))); return false; }
            refresh();
            return true;
          }} trigger={<Button size="sm" variant="ghost">{t("slCancelOrder")}</Button>} />
        </div>
      )}
      {o.customer_reference && <p className="text-xs">{t("slCustomerRef")}: <span dir="ltr" className="break-all font-mono">{o.customer_reference}</span> — {t("slAwaitingReview")}</p>}
      {o.admin_note && <p className="text-xs text-muted-foreground">{t("slAdminNote")}: {o.admin_note}</p>}
      {o.allocation && (
        <div className="space-y-1 rounded-lg border border-border p-3">
          <p className="flex flex-wrap items-center gap-2 font-semibold">{t("slAllocationRecord")}: <span dir="ltr">{formatAmount(o.allocation.token_qty, lang, 18)} {o.symbol}</span><StatusBadge status={o.allocation.status} prefix="slAs_" /></p>
          <p className="text-xs text-muted-foreground">{t("slInternalLedger")}</p>
          {o.allocation.schedule.length > 0 && (
            <ul className="space-y-1 text-xs">
              {o.allocation.schedule.map((s) => <li key={s.seq} className="flex flex-wrap gap-2"><span>#{s.seq}</span><span>{s.due_at ? formatDate(s.due_at, lang) : t("slTgePlus").replace("{d}", String(s.offset_days))}</span><span dir="ltr">{formatAmount(s.token_qty, lang, 18)} {o.symbol}</span><StatusBadge status={s.status} prefix="slDs_" /></li>)}
            </ul>
          )}
        </div>
      )}
    </article>
  );
}
