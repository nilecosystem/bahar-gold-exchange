import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { errorText, formatDate, useI18n } from "@/lib/i18n";
import { beginPayment } from "@/lib/payments.functions";
import { checkoutMethodsQuery, networksQuery, newPaymentKey, orderPaymentsQuery, type CheckoutMethod, type PaymentRow } from "@/lib/payments/client";
import { formatCryptoAmount, isOpenStatus, normalizeTxid } from "@/lib/payments/rules";
import { PaymentStatusBadge } from "./PaymentStatusBadge";
import { ReceiptPreview, ReceiptUpload } from "./ReceiptUpload";

export type OrderSummary = { id: string; sku: string; status: string; payment_method: string | null; reference: string | null; amount_usd: number | null };

/** Payment panel for one order: start/continue/cancel a payment, crypto instructions, receipt upload and TXID submission. */
export function OrderPayment({ order }: { order: OrderSummary }) {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const { data: payments = [] } = useQuery(orderPaymentsQuery(order.id));
  const { data: methods = [] } = useQuery({ ...checkoutMethodsQuery(order.sku), enabled: order.status === "pending_payment" });
  const begin = useServerFn(beginPayment);
  const [method, setMethod] = useState(order.payment_method ?? "");
  const [key, setKey] = useState(newPaymentKey);
  const [busy, setBusy] = useState(false);
  const [changing, setChanging] = useState(false);

  const open = payments.find((p) => isOpenStatus(p.status));
  const refresh = () => { qc.invalidateQueries({ queryKey: ["order-payments", order.id] }); qc.invalidateQueries({ queryKey: ["my-orders"] }); };

  const start = async () => {
    if (!method) { toast.error(t("choosePayment")); return; }
    setBusy(true);
    try {
      const r = await begin({ data: { orderId: order.id, methodId: method, key, origin: window.location.origin } });
      if (r.kind === "redirect") { window.location.href = r.url; return; }
      setKey(newPaymentKey()); setChanging(false); refresh();
    } catch (e) {
      toast.error(errorText((e as Error).message, t));
    } finally { setBusy(false); }
  };

  return (
    <div className="mt-3 space-y-3 rounded-xl border border-border bg-surface/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        {order.reference && <span>{t("orderRef")}: <b className="text-foreground" dir="ltr">{order.reference}</b></span>}
        {order.amount_usd != null && <span>{t("payTotalUsd")}: <b className="tabular text-foreground">${Number(order.amount_usd).toFixed(2)}</b></span>}
      </div>

      {open && !changing ? (
        <OpenPayment payment={open} onChanged={refresh} onChangeMethod={() => setChanging(true)} />
      ) : order.status === "pending_payment" ? (
        <MethodPicker methods={methods} value={method} onChange={setMethod} busy={busy} onStart={start} />
      ) : null}

      {payments.length > 0 && (
        <details className="text-xs">
          <summary className="cursor-pointer text-muted-foreground">{t("payHistory")}</summary>
          <ul className="mt-2 space-y-1">
            {payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2">
                <span dir="ltr">{p.reference}</span>
                <span className="tabular">${Number(p.total_usd).toFixed(2)}</span>
                <PaymentStatusBadge status={p.status} mode={p.mode} />
                <span className="text-muted-foreground">{formatDate(p.created_at, lang)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function MethodPicker({ methods, value, onChange, busy, onStart }: { methods: CheckoutMethod[]; value: string; onChange: (v: string) => void; busy: boolean; onStart: () => void }) {
  const { t, lang } = useI18n();
  const chosen = methods.find((m) => m.id === value);
  if (!methods.length) return <p className="text-sm text-muted-foreground">{t("noPaymentMethods")}</p>;
  return (
    <div className="space-y-2">
      <Label htmlFor="pay-method">{t("payChoose")}</Label>
      <select id="pay-method" className="w-full rounded-lg border border-input bg-surface/80 p-2.5 text-sm" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">—</option>
        {(["iran", "international", "crypto"] as const).map((rg) => {
          const list = methods.filter((m) => (m.region ?? "international") === rg);
          return list.length ? <optgroup key={rg} label={t(`rg_${rg}`)}>{list.map((m) => <option key={m.id} value={m.id}>{lang === "fa" ? m.name_fa : m.name_en}</option>)}</optgroup> : null;
        })}
      </select>
      {chosen && !chosen.is_live && <p className="rounded-md bg-muted p-2 text-xs">{t("payTestOnly")}</p>}
      <Button variant="gold" className="w-full" disabled={busy || !value} onClick={onStart}>
        {chosen?.adapter === "paypal" ? t("payPaypalGo") : t("payStart")}
      </Button>
    </div>
  );
}

function CopyButton({ value }: { value: string }) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      className="ms-2 inline-flex items-center gap-1 rounded-md border border-primary/30 bg-gold-soft px-2 py-0.5 text-[11px] font-medium text-primary transition hover:brightness-110"
      onClick={() => { navigator.clipboard.writeText(value); toast.success(t("copied")); }}
    >
      <Copy className="size-3" />
      {t("copy")}
    </button>
  );
}

function OpenPayment({ payment: p, onChanged, onChangeMethod }: { payment: PaymentRow; onChanged: () => void; onChangeMethod: () => void }) {
  const { t, lang } = useI18n();
  const { data: networks = [] } = useQuery(networksQuery);
  const net = networks.find((n) => n.id === p.network);
  const [txid, setTxid] = useState("");
  const [busy, setBusy] = useState(false);

  const submitTx = async () => {
    const tx = normalizeTxid(net?.family ?? "other", txid);
    if (!tx) { toast.error(t("invalid_txid")); return; }
    setBusy(true);
    const { error } = await supabase.rpc("payment_submit_txid", { _payment: p.id, _txid: tx });
    setBusy(false);
    if (error) { toast.error(errorText(error.message, t)); return; }
    toast.success(t("payUnderReview")); onChanged();
  };
  const cancel = async () => {
    setBusy(true);
    const { error } = await supabase.rpc("payment_cancel_mine", { _payment: p.id });
    setBusy(false);
    if (error) { toast.error(errorText(error.message, t)); return; }
    toast.success(t("payCancelledMsg")); onChanged();
  };

  return (
    <div className="space-y-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">{t("paymentRef")}: <b className="text-foreground" dir="ltr">{p.reference}</b></span>
        <PaymentStatusBadge status={p.status} mode={p.mode} />
      </div>
      {p.mode === "sandbox" && <p className="rounded-lg bg-muted p-2.5 text-xs">{t("payAdminTest")}</p>}
      {Number(p.fee_usd) > 0 && <p className="text-xs text-muted-foreground">{t("payFee")}: ${Number(p.fee_usd).toFixed(2)} · {t("payTotalUsd")}: ${Number(p.total_usd).toFixed(2)}</p>}

      {p.adapter === "crypto_manual" && p.status === "awaiting_payment" && (
        <div className="space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs text-muted-foreground">{t("paySendExactly")}</p>
              <p className="tabular text-lg font-bold text-primary" dir="ltr">
                {formatCryptoAmount(p.amount_due)} {p.asset}
                <CopyButton value={formatCryptoAmount(p.amount_due)} />
              </p>
            </div>
            <span className="rounded-full border border-electric/35 bg-electric-soft px-3 py-1 text-xs font-semibold text-electric" dir="ltr">
              {net?.name ?? p.network}
            </span>
          </div>
          <div className="space-y-1 rounded-lg border border-border/80 bg-background/70 p-3">
            <p className="text-xs text-muted-foreground">{t("payToAddress")}</p>
            <p className="break-all font-mono text-xs leading-relaxed text-foreground" dir="ltr">
              {p.pay_to_address}
              <CopyButton value={p.pay_to_address ?? ""} />
            </p>
          </div>
          {p.contract_address && <p className="break-all text-xs" dir="ltr"><span className="text-muted-foreground">{t("payContract")}: </span>{p.contract_address}</p>}
          <p className="text-xs font-semibold text-destructive">{t("payNetworkWarn")}</p>
          <p className="text-xs text-muted-foreground">{Number(p.quote_rate_usd) === 1 ? t("payStableNote") : t("payQuoteNote")}</p>
          {p.expires_at && <p className="text-xs text-muted-foreground">{t("payExpires")}: {formatDate(p.expires_at, lang)} {new Date(p.expires_at).toLocaleTimeString(lang === "fa" ? "fa-IR" : "en-US", { hour: "2-digit", minute: "2-digit" })}</p>}
          <div className="space-y-1.5 pt-1">
            <Label htmlFor={`tx-${p.id}`}>{t("payTxid")}</Label>
            <Input id={`tx-${p.id}`} dir="ltr" value={txid} onChange={(e) => setTxid(e.target.value)} maxLength={130} autoComplete="off" />
            <p className="text-xs text-muted-foreground">{t("payTxidNote")}</p>
            <Button variant="gold" className="w-full" disabled={busy || !txid.trim()} onClick={submitTx}>{t("payTxidSubmit")}</Button>
          </div>
        </div>
      )}

      {p.adapter === "manual_receipt" && p.status === "awaiting_payment" && (
        <div className="space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-3.5">
          <p className="text-xs text-muted-foreground">{t("payTransferTo")}</p>
          <p className="tabular text-lg font-bold text-primary" dir="ltr">
            {p.currency === "IRT" ? `${Number(p.amount_due).toLocaleString("en-US")} ${lang === "fa" ? "تومان" : "Toman"}` : `$${Number(p.amount_due).toFixed(2)}`}
          </p>
          <div className="space-y-1 rounded-lg border border-border/80 bg-background/70 p-3">
            <p className="whitespace-pre-wrap break-all font-mono text-xs leading-relaxed text-foreground" dir="ltr">
              {p.pay_to_details}
            </p>
            {p.pay_to_details && <CopyButton value={p.pay_to_details} />}
          </div>
          {p.expires_at && <p className="text-xs text-muted-foreground">{t("payExpires")}: {formatDate(p.expires_at, lang)}</p>}
          <ReceiptUpload id={p.id} onSubmit={async (path, ref) => {
            const { error } = await supabase.rpc("payment_submit_receipt", { _payment: p.id, _path: path, _reference: ref });
            if (error) throw error;
            toast.success(t("receiptSent")); onChanged();
          }} />
        </div>
      )}

      {p.adapter === "manual_receipt" && p.status === "processing" && (
        <div className="space-y-2 rounded-xl border border-warning/35 bg-warning/10 p-3 text-xs">
          <p className="flex items-center gap-1.5 font-semibold text-warning">
            <CheckCircle2 className="size-4 shrink-0" />
            {t("payReceiptReview")}
          </p>
          {p.receipt_reference && (
            <p className="text-muted-foreground">
              {t("pmTrackingLabel")}: <span className="font-mono text-foreground" dir="ltr">{p.receipt_reference}</span>
            </p>
          )}
          {p.receipt_path && <ReceiptPreview path={p.receipt_path} />}
        </div>
      )}

      {p.adapter === "crypto_manual" && p.status === "processing" && (
        <div className="space-y-2 rounded-xl border border-warning/35 bg-warning/10 p-3 text-xs">
          <p className="flex items-center gap-1.5 font-semibold text-warning">
            <CheckCircle2 className="size-4 shrink-0" />
            {t("payUnderReview")}
          </p>
          {p.txid && (
            <p className="break-all text-muted-foreground">
              {t("pmTxHashLabel")}: <span className="font-mono text-foreground" dir="ltr">{p.txid}</span>
            </p>
          )}
        </div>
      )}

      {p.adapter === "paypal" && (p.status === "pending" || p.status === "processing") && (
        <p className="rounded-lg bg-muted p-2.5 text-xs">{t("payPending")}</p>
      )}

      {(p.status === "created" || p.status === "pending" || p.status === "awaiting_payment") && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" disabled={busy} onClick={onChangeMethod}>{t("payChangeMethod")}</Button>
          <Button variant="ghost" size="sm" disabled={busy} onClick={cancel}>{t("payCancel")}</Button>
        </div>
      )}
    </div>
  );
}
