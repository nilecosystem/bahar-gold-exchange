import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ChevronDown, ChevronUp, Download, FlaskConical, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { formatDate, useI18n, type DictKey } from "@/lib/i18n";
import { downloadCsv, formatAmount, ordersAdminQuery, profilesMapQuery } from "@/lib/presale";
import { ConfirmAction, Field, StatusBadge, card, sel, usePresaleRun } from "./shared";

const ORDER_STATUSES = ["pending_payment", "payment_submitted", "payment_verified", "allocated", "rejected", "cancelled", "expired"] as const;
const SOURCES = ["block_explorer", "bank_statement", "provider_dashboard", "provider_webhook", "other"] as const;
type OrderRow = Awaited<ReturnType<typeof ordersAdminQuery.queryFn>>[number];

export function PresaleOrdersAdmin() {
  const { t, lang } = useI18n();
  const { data: rows = [] } = useQuery(ordersAdminQuery);
  const { data: users } = useQuery(profilesMapQuery);
  const [q, setQ] = useState(""); const [st, setSt] = useState("all"); const [sandbox, setSandbox] = useState("all");
  const [open, setOpen] = useState<string | null>(null);
  const email = (id: string) => users?.get(id)?.email ?? id.slice(0, 8);
  const list = useMemo(() => rows.filter((o) => {
    if (st !== "all" && o.status !== st) return false;
    if (sandbox !== "all" && String(o.sandbox) !== sandbox) return false;
    const s = q.trim().toLowerCase();
    return !s || [String(o.order_no), email(o.user_id), o.customer_reference, o.tokens?.symbol, o.presale_campaigns?.title_en, o.id].some((v) => v?.toLowerCase().includes(s));
  }), [rows, q, st, sandbox, users]);
  const exportCsv = () => downloadCsv(`presale-orders-${new Date().toISOString().slice(0, 10)}.csv`, list.map((o) => ({
    order_no: o.order_no, order_id: o.id, user_id: o.user_id, email: email(o.user_id), token: o.tokens?.symbol, campaign: o.presale_campaigns?.title_en,
    phase: o.presale_phases ? `#${o.presale_phases.phase_no} ${o.presale_phases.name_en}` : "", token_qty: o.token_qty, unit_price: o.unit_price,
    currency: o.price_currency, total: o.total_amount, payment_method: o.payment_method_id, country: o.country_code, status: o.status,
    verification: o.verification_status, customer_reference_unverified: o.customer_reference, sandbox: o.sandbox, created_at: o.created_at, expires_at: o.expires_at,
  })));
  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">{t("slOrders")}</h2>
      <div className="flex flex-wrap items-end gap-2">
        <Field label={t("search")} htmlFor="po-q" className="min-w-48 flex-1"><Input id="po-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("slSearchOrders")} /></Field>
        <Field label={t("status")} htmlFor="po-st"><select id="po-st" className={sel} value={st} onChange={(e) => setSt(e.target.value)}><option value="all">{t("slAll")}</option>{ORDER_STATUSES.map((s) => <option key={s} value={s}>{t(`slOs_${s}` as DictKey)}</option>)}</select></Field>
        <Field label={t("slSandbox")} htmlFor="po-sb"><select id="po-sb" className={sel} value={sandbox} onChange={(e) => setSandbox(e.target.value)}><option value="all">{t("slAll")}</option><option value="false">{t("slReal")}</option><option value="true">{t("slSandbox")}</option></select></Field>
        <Button variant="outline" onClick={exportCsv} disabled={!list.length}><Download />{t("slExport")}</Button>
      </div>
      {list.length === 0 && <p className="text-sm text-muted-foreground">{t("slNoOrders")}</p>}
      <ul className="space-y-2">
        {list.map((o) => (
          <li key={o.id} className="rounded-lg border border-border text-sm">
            <button type="button" className="flex w-full flex-wrap items-center gap-2 p-3 text-start" onClick={() => setOpen(open === o.id ? null : o.id)} aria-expanded={open === o.id}>
              {open === o.id ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
              <span className="font-mono font-bold" dir="ltr">#{o.order_no}</span>
              <span dir="ltr">{formatAmount(o.token_qty, lang)} {o.tokens?.symbol}</span>
              <span className="text-muted-foreground" dir="ltr">= {formatAmount(o.total_amount, lang)} {o.price_currency}</span>
              <span className="truncate text-muted-foreground">{email(o.user_id)}</span>
              {o.sandbox && <Badge variant="secondary"><FlaskConical className="size-3" />{t("slSandbox")}</Badge>}
              <span className="ms-auto flex gap-1"><StatusBadge status={o.status} prefix="slOs_" /><StatusBadge status={o.verification_status} prefix="slVs_" /></span>
            </button>
            {open === o.id && <OrderDetail o={o} email={email(o.user_id)} />}
          </li>
        ))}
      </ul>
    </section>
  );
}

function OrderDetail({ o, email }: { o: OrderRow; email: string }) {
  const { t, lang } = useI18n();
  const run = usePresaleRun();
  const [f, setF] = useState({ source: "block_explorer", reference: "", amount: "", network: o.payment_methods?.network ?? "", evidence: "", notes: "" });
  const open = o.status === "pending_payment" || o.status === "payment_submitted";
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const record = async (reject: boolean, note: string) => {
    if (!reject && (f.reference.trim().length < 4 || !/^\d+(\.\d+)?$/.test(f.amount.trim()))) { toast.error(t("slVerifyInvalid")); return false; }
    if (f.evidence.trim() && !/^https:\/\//.test(f.evidence.trim())) { toast.error(t("lcHttps")); return false; }
    let result = "";
    const ok = await run(async () => {
      const r = await supabase.rpc("presale_record_verification", {
        _order: o.id, _source: f.source, _reference: f.reference.trim(), _amount: reject ? 0 : Number(f.amount), _asset: o.price_currency,
        _network: f.network.trim(), _evidence: f.evidence.trim(), _notes: reject ? note : (note || f.notes.trim()), _reject: reject,
      });
      result = (r.data as string | null) ?? ""; return r;
    }, reject ? "slOrderRejected" : "saved");
    if (ok && result === "underpaid") toast.warning(t("slUnderpaid"));
    return ok;
  };
  const verifs = o.presale_payment_verifications ?? [];
  const alloc = Array.isArray(o.presale_allocations) ? o.presale_allocations[0] : o.presale_allocations;
  return (
    <div className="space-y-4 border-t border-border p-3">
      <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
        {([
          [t("slOrderId"), <span dir="ltr" className="font-mono text-xs">{o.id}</span>],
          [t("slUser"), <span dir="ltr">{email} · <span className="font-mono text-xs">{o.user_id}</span></span>],
          [t("slToken"), o.tokens?.symbol],
          [t("slCampaign"), lang === "fa" ? o.presale_campaigns?.title_fa || o.presale_campaigns?.title_en : o.presale_campaigns?.title_en],
          [t("slPhase"), o.presale_phases ? `#${o.presale_phases.phase_no} ${lang === "fa" ? o.presale_phases.name_fa || o.presale_phases.name_en : o.presale_phases.name_en}` : "—"],
          [t("slQty"), <span dir="ltr">{formatAmount(o.token_qty, lang, 18)}</span>],
          [t("slUnitPrice"), <span dir="ltr">{formatAmount(o.unit_price, lang, 18)} {o.price_currency}</span>],
          [t("slTotal"), <span dir="ltr">{formatAmount(o.total_amount, lang, 18)} {o.price_currency}</span>],
          [t("slPaymentMethod"), lang === "fa" ? o.payment_methods?.name_fa : o.payment_methods?.name_en],
          [t("slDeclaredCountry"), o.country_code],
          [t("slCreated"), formatDate(o.created_at, lang)],
          [t("slExpires"), formatDate(o.expires_at, lang)],
          [t("slAllocationRecord"), alloc ? <StatusBadge status={alloc.status} prefix="slAs_" /> : t("slNone")],
        ] as const).map(([k, v]) => <div key={k} className="flex gap-2"><dt className="text-muted-foreground">{k}:</dt><dd>{v}</dd></div>)}
      </dl>
      <p className="rounded-md border border-dashed border-border p-2 text-xs">
        <b>{t("slCustomerRef")}:</b> <span dir="ltr" className="break-all font-mono">{o.customer_reference ?? "—"}</span> — {t("slCustomerRefHint")}
      </p>
      {o.admin_note && <p className="text-xs text-muted-foreground">{t("slAdminNote")}: {o.admin_note}</p>}
      {verifs.length > 0 && (
        <div className="space-y-1">
          <h4 className="font-semibold">{t("slVerifications")}</h4>
          <ul className="space-y-1 text-xs">
            {verifs.map((v) => (
              <li key={v.id} className="flex flex-wrap gap-2 rounded border border-border p-2">
                <StatusBadge status={v.result} prefix="slVr_" />
                <span>{t(`slSrc_${v.source}` as DictKey)}</span>
                <span dir="ltr" className="break-all font-mono">{v.external_reference}</span>
                <span dir="ltr">{formatAmount(v.amount_received, lang, 18)} {v.asset}{v.network ? ` · ${v.network}` : ""}</span>
                {v.evidence_url && <a href={v.evidence_url} target="_blank" rel="noopener noreferrer" className="text-primary underline">{t("slEvidence")}</a>}
                <span className="ms-auto text-muted-foreground">{formatDate(v.created_at, lang)}</span>
                {v.notes && <span className="w-full text-muted-foreground">{v.notes}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
      {open && (
        <div className="space-y-3 rounded-lg border border-primary/40 p-3">
          <h4 className="flex items-center gap-2 font-semibold"><ShieldCheck className="size-4 text-primary" />{t("slRecordVerification")}</h4>
          <p className="text-xs text-muted-foreground">{t("slVerifyHint")}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <Field label={t("slSource")} htmlFor={`v-src-${o.id}`}><select id={`v-src-${o.id}`} className={`${sel} w-full`} value={f.source} onChange={set("source")}>{SOURCES.map((s) => <option key={s} value={s}>{t(`slSrc_${s}` as DictKey)}</option>)}</select></Field>
            <Field label={t("slExternalRef")} htmlFor={`v-ref-${o.id}`} hint={t("slExternalRefHint")}><Input id={`v-ref-${o.id}`} dir="ltr" value={f.reference} onChange={set("reference")} /></Field>
            <Field label={`${t("slAmountReceived")} (${o.price_currency})`} htmlFor={`v-amt-${o.id}`}><Input id={`v-amt-${o.id}`} dir="ltr" inputMode="decimal" value={f.amount} onChange={set("amount")} /></Field>
            <Field label={t("slNetwork")} htmlFor={`v-net-${o.id}`}><Input id={`v-net-${o.id}`} dir="ltr" value={f.network} onChange={set("network")} /></Field>
            <Field label={t("slEvidenceUrl")} htmlFor={`v-ev-${o.id}`} hint={t("slOptional")}><Input id={`v-ev-${o.id}`} dir="ltr" value={f.evidence} onChange={set("evidence")} placeholder="https://" /></Field>
            <Field label={t("slNoteOptional")} htmlFor={`v-n-${o.id}`}><Textarea id={`v-n-${o.id}`} value={f.notes} onChange={set("notes")} /></Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <ConfirmAction title={t("slConfirmVerify")} description={t("slConfirmVerifyHint")} onConfirm={(n) => record(false, n)} trigger={<Button size="sm" variant="gold">{t("slRecordVerification")}</Button>} />
            <ConfirmAction requireNote destructive title={t("slRejectPayment")} description={t("slRejectPaymentHint")} onConfirm={(n) => record(true, n)} trigger={<Button size="sm" variant="outline">{t("slRejectPayment")}</Button>} />
            <ConfirmAction withNote destructive title={t("slCancelOrder")} onConfirm={(n) => run(() => supabase.rpc("presale_cancel_order", { _order: o.id, _note: n || undefined }))} trigger={<Button size="sm" variant="ghost">{t("slCancelOrder")}</Button>} />
          </div>
        </div>
      )}
    </div>
  );
}
