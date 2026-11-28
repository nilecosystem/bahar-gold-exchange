import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { errorText, formatDate, useI18n, type DictKey } from "@/lib/i18n";
import { adminSyncPayment } from "@/lib/payments.functions";
import { networksQuery, type PaymentRow } from "@/lib/payments/client";
import { PAYMENT_STATUSES, canTransition, explorerTxUrl, formatCryptoAmount, type PaymentStatus } from "@/lib/payments/rules";
import { downloadCsv } from "@/lib/presale";
import { pmCard } from "./PaymentManagement";
import { PaymentStatusBadge } from "./PaymentStatusBadge";
import { ReceiptLink } from "./ReceiptUpload";

const sel = "rounded-md border border-input bg-background p-2 text-sm";
type AdminPayment = PaymentRow & { user_id: string; provider_ref: string | null; capture_ref: string | null; received_amount: number | null; confirmations: number | null; verification_method: string | null; orders: { reference: string | null; sku: string; status: string } | null };

/** Transactions: search/filter every payment, verify crypto after explorer review, record failures/refunds, sync PayPal, export. */
export function PaymentTransactionsAdmin() {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const [status, setStatus] = useState<"" | PaymentStatus>("");
  const [method, setMethod] = useState("");
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const { data: rows = [] } = useQuery({
    queryKey: ["pm-payments", status],
    queryFn: async () => {
      let query = supabase.from("payments").select("*, orders(reference,sku,status)").order("created_at", { ascending: false }).limit(500);
      if (status) query = query.eq("status", status);
      return ((await query).data ?? []) as unknown as AdminPayment[];
    },
  });
  const methods = useMemo(() => [...new Set(rows.map((r) => r.method_id))], [rows]);
  const needle = q.trim().toLowerCase();
  const shown = rows.filter((r) => (!method || r.method_id === method) && (!needle || [r.reference, r.txid, r.provider_ref, r.orders?.reference, r.order_id].some((v) => v?.toLowerCase().includes(needle))));
  const expire = async () => {
    const { data, error } = await supabase.rpc("payments_expire_stale");
    if (error) toast.error(errorText(error.message, t)); else { toast.success(`${data ?? 0}`); qc.invalidateQueries({ queryKey: ["pm-payments"] }); }
  };
  const exportCsv = () => downloadCsv(`payments-${new Date().toISOString().slice(0, 10)}.csv`, shown.map((r) => ({
    reference: r.reference, order: r.orders?.reference ?? r.order_id, method: r.method_id, mode: r.mode, status: r.status,
    amount_usd: r.amount_usd, fee_usd: r.fee_usd, total_usd: r.total_usd, currency: r.currency, amount_due: r.amount_due,
    network: r.network, txid: r.txid, provider_ref: r.provider_ref, capture_ref: r.capture_ref, verification: r.verification_method,
    created_at: r.created_at, completed_at: r.completed_at, failure_reason: r.failure_reason,
  })));

  return (
    <section className={`${pmCard} mt-4 space-y-3`}>
      <div className="flex flex-wrap items-end gap-2">
        <Input className="min-w-0 flex-1" placeholder={t("pmSearch")} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t("pmSearch")} />
        <select className={sel} value={status} onChange={(e) => setStatus(e.target.value as "" | PaymentStatus)} aria-label={t("pmAllStatuses")}>
          <option value="">{t("pmAllStatuses")}</option>
          {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{t(`ps_${s}` as DictKey)}</option>)}
        </select>
        <select className={sel} value={method} onChange={(e) => setMethod(e.target.value)} aria-label={t("pmAllMethods")}>
          <option value="">{t("pmAllMethods")}</option>
          {methods.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <Button size="sm" variant="outline" onClick={exportCsv} disabled={!shown.length}>{t("pmExport")}</Button>
        <Button size="sm" variant="outline" onClick={expire}>{t("pmExpireNow")}</Button>
      </div>
      {!shown.length && <p className="text-sm text-muted-foreground">{t("pmNoPayments")}</p>}
      <ul className="divide-y divide-border">
        {shown.map((r) => (
          <li key={r.id} className="py-2">
            <button type="button" className="flex w-full flex-wrap items-center justify-between gap-2 text-start text-sm" onClick={() => setOpenId(openId === r.id ? null : r.id)}>
              <span dir="ltr" className="font-mono">{r.reference}</span>
              <span className="text-xs text-muted-foreground" dir="ltr">{r.orders?.reference} · {r.method_id}</span>
              <span className="tabular">${Number(r.total_usd).toFixed(2)}</span>
              <PaymentStatusBadge status={r.status} mode={r.mode} />
              <span className="text-xs text-muted-foreground">{formatDate(r.created_at, lang)}</span>
            </button>
            {openId === r.id && <PaymentDetail p={r} />}
          </li>
        ))}
      </ul>
    </section>
  );
}

function PaymentDetail({ p }: { p: AdminPayment }) {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const { data: nets = [] } = useQuery(networksQuery);
  const { data: events = [] } = useQuery({ queryKey: ["pm-events", p.id], queryFn: async () => (await supabase.from("payment_events").select("*").eq("payment_id", p.id).order("created_at")).data ?? [] });
  const sync = useServerFn(adminSyncPayment);
  const [received, setReceived] = useState("");
  const [conf, setConf] = useState("");
  const [busy, setBusy] = useState(false);
  const net = nets.find((n) => n.id === p.network);
  const link = explorerTxUrl(net?.explorer_tx_url, p.txid);
  const done = () => { qc.invalidateQueries({ queryKey: ["pm-payments"] }); qc.invalidateQueries({ queryKey: ["pm-events", p.id] }); qc.invalidateQueries({ queryKey: ["adm-orders"] }); qc.invalidateQueries({ queryKey: ["pm-dash"] }); };

  const verify = async () => {
    if (!window.confirm(t("pmVerifyConfirm"))) return;
    setBusy(true);
    const { error } = await supabase.rpc("payment_admin_verify_crypto", { _payment: p.id, _received: Number(received), _confirmations: Math.floor(Number(conf)) });
    setBusy(false);
    if (error) toast.error(errorText(error.message, t)); else { toast.success(t("pmSaved")); done(); }
  };
  const verifyReceipt = async () => {
    if (!window.confirm(t("pmVerifyConfirm"))) return;
    setBusy(true);
    const { error } = await supabase.rpc("payment_admin_verify_receipt", { _payment: p.id, _received: Number(received) });
    setBusy(false);
    if (error) toast.error(errorText(error.message, t)); else { toast.success(t("pmSaved")); done(); }
  };
  const setStatus = async (to: "failed" | "cancelled" | "refunded") => {
    const reason = window.prompt(t("pmReasonPrompt"))?.trim();
    if (!reason) return;
    setBusy(true);
    const { error } = await supabase.rpc("payment_admin_set_status", { _payment: p.id, _status: to, _reason: reason });
    setBusy(false);
    if (error) toast.error(errorText(error.message, t)); else { toast.success(t("pmSaved")); done(); }
  };
  const doSync = async () => {
    setBusy(true);
    try { const r = await sync({ data: { paymentId: p.id } }); toast(t(`ps_${r.result === "mismatch" || r.result === "not_found" || r.result === "not_configured" ? "failed" : r.result}` as DictKey)); done(); }
    catch (e) { toast.error(errorText((e as Error).message, t)); }
    finally { setBusy(false); }
  };
  const row = (k: string, v: string | number | null | undefined) => v == null || v === "" ? null : <p className="flex flex-wrap justify-between gap-2"><span className="text-muted-foreground">{k}</span><span className="break-all" dir="ltr">{v}</span></p>;

  return (
    <div className="mt-2 space-y-3 rounded-lg border border-border p-3 text-xs">
      <div className="grid gap-1 sm:grid-cols-2">
        {row(t("pmAsset"), `${formatCryptoAmount(p.amount_due)} ${p.currency}`)}
        {row(t("payNetwork"), net?.name ?? p.network)}
        {row(t("payToAddress"), p.pay_to_address)}
        {row(t("payContract"), p.contract_address)}
        {row("TXID", p.txid)}
        {row(t("payToAddress"), p.pay_to_details)}
        {row(t("receiptRef"), p.receipt_reference)}
        {row("PayPal", p.provider_ref)}
        {row("Capture", p.capture_ref)}
        {row(t("pmReceived"), p.received_amount == null ? null : formatCryptoAmount(p.received_amount))}
        {row(t("pmConfirmations"), p.confirmations)}
        {row(t("ps_failed"), p.failure_reason)}
      </div>
      {link && <a href={link} target="_blank" rel="noopener noreferrer" className="text-primary underline">Explorer ↗</a>}

      {p.receipt_path && <ReceiptLink path={p.receipt_path} />}
      {p.adapter === "manual_receipt" && p.status === "processing" && (
        <div className="space-y-2 rounded-md border border-primary/30 bg-primary/5 p-2">
          <p className="text-muted-foreground">{t("pmReceiptHelp")}</p>
          <div className="space-y-1"><Label htmlFor={`rr-${p.id}`}>{t("pmReceived")} ({p.currency}) ≥ {formatCryptoAmount(p.amount_due)}</Label><Input id={`rr-${p.id}`} dir="ltr" type="number" step="any" min={0} value={received} onChange={(e) => setReceived(e.target.value)} /></div>
          <Button size="sm" variant="gold" disabled={busy || !received} onClick={verifyReceipt}>{t("pmVerifyReceipt")}</Button>
        </div>
      )}
      {p.adapter === "crypto_manual" && p.status === "processing" && (
        <div className="space-y-2 rounded-md border border-primary/30 bg-primary/5 p-2">
          <p className="text-muted-foreground">{t("pmVerifyHelp")}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="space-y-1"><Label htmlFor={`rc-${p.id}`}>{t("pmReceived")} ({p.currency})</Label><Input id={`rc-${p.id}`} dir="ltr" type="number" step="any" min={0} value={received} onChange={(e) => setReceived(e.target.value)} /></div>
            <div className="space-y-1"><Label htmlFor={`cf-${p.id}`}>{t("pmConfirmations")} (≥ {net?.min_confirmations ?? 0})</Label><Input id={`cf-${p.id}`} type="number" min={0} value={conf} onChange={(e) => setConf(e.target.value)} /></div>
          </div>
          <Button size="sm" variant="gold" disabled={busy || !received || conf === ""} onClick={verify}>{t("pmVerify")}</Button>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {p.adapter === "paypal" && p.provider_ref && <Button size="sm" variant="outline" disabled={busy} onClick={doSync}>{t("pmSync")}</Button>}
        {canTransition(p.status, "failed") && <Button size="sm" variant="outline" disabled={busy} onClick={() => setStatus("failed")}>{t("pmMarkFailed")}</Button>}
        {canTransition(p.status, "cancelled") && <Button size="sm" variant="outline" disabled={busy} onClick={() => setStatus("cancelled")}>{t("pmMarkCancelled")}</Button>}
        {canTransition(p.status, "refunded") && <Button size="sm" variant="outline" disabled={busy} onClick={() => setStatus("refunded")}>{t("pmRecordRefund")}</Button>}
      </div>
      <ol className="space-y-1 border-t border-border pt-2">
        {events.map((e) => (
          <li key={e.id} className="flex flex-wrap gap-2"><span className="text-muted-foreground">{formatDate(e.created_at, lang)} {new Date(e.created_at).toLocaleTimeString()}</span><b>{e.event_type}</b><span>{e.source}</span>{e.to_status && <span>→ {t(`ps_${e.to_status}` as DictKey)}</span>}</li>
        ))}
      </ol>
    </div>
  );
}

/** Raw payment event log (state changes, provider events, webhooks) across all payments. */
export function PaymentLogsAdmin() {
  const { t, lang } = useI18n();
  const [source, setSource] = useState("");
  const { data: events = [] } = useQuery({
    queryKey: ["pm-logs", source],
    queryFn: async () => {
      let query = supabase.from("payment_events").select("*, payments(reference)").order("created_at", { ascending: false }).limit(300);
      if (source) query = query.eq("source", source);
      return (await query).data ?? [];
    },
  });
  return (
    <section className={`${pmCard} mt-4 space-y-3`}>
      <div className="flex flex-wrap gap-2">
        <select className={sel} value={source} onChange={(e) => setSource(e.target.value)} aria-label={t("pmSource")}>
          <option value="">{t("pmSource")}</option>
          {["system", "customer", "admin", "provider_webhook", "provider_api"].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <Button size="sm" variant="outline" disabled={!events.length} onClick={() => downloadCsv("payment-events.csv", events.map((e) => ({ when: e.created_at, payment: (e.payments as { reference?: string } | null)?.reference ?? "", source: e.source, event: e.event_type, from: e.from_status, to: e.to_status, detail: e.detail })))}>{t("pmExport")}</Button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead><tr className="text-muted-foreground"><th className="p-1 text-start">{t("pmWhen")}</th><th className="p-1 text-start">{t("paymentRef")}</th><th className="p-1 text-start">{t("pmSource")}</th><th className="p-1 text-start">{t("pmEvent")}</th><th className="p-1 text-start">→</th></tr></thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id} className="border-t border-border">
                <td className="p-1">{formatDate(e.created_at, lang)} {new Date(e.created_at).toLocaleTimeString()}</td>
                <td className="p-1 font-mono" dir="ltr">{(e.payments as { reference?: string } | null)?.reference ?? "—"}</td>
                <td className="p-1">{e.source}</td>
                <td className="p-1">{e.event_type}</td>
                <td className="p-1">{e.to_status ? t(`ps_${e.to_status}` as DictKey) : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
