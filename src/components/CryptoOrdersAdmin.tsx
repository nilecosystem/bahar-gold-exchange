import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { CryptoSellsAdmin } from "@/components/CryptoSellsAdmin";
import { useI18n } from "@/lib/i18n";
import { CryptoTradeConfirmation, PrivateTradeReceipt } from './CryptoTradeEvidence';

export function CryptoOrdersAdmin() {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const { data: orders = [] } = useQuery({ queryKey: ["adm-crypto-orders"], refetchInterval: 30_000, queryFn: async () => (await supabase.from("crypto_orders").select("*").order("created_at", { ascending: false }).limit(200)).data ?? [] });
  const { data: reqs = [] } = useQuery({ queryKey: ["adm-dev-requests"], queryFn: async () => (await supabase.from("dev_requests").select("*").order("created_at", { ascending: false }).limit(200)).data ?? [] });
  const { data: services = [] } = useQuery({ queryKey: ["adm-dev-services"], queryFn: async () => (await supabase.from("dev_services").select("*").order("sort")).data ?? [] });
  const refresh = () => qc.invalidateQueries();


  return (
    <div className="space-y-8">
      <CryptoSellsAdmin />
      <section>
        <h3 className="mb-3 font-bold">{t("admCryptoOrders")}</h3>
        {orders.length === 0 && <p className="text-sm text-muted-foreground">—</p>}
        {orders.map((o) => (
          <div key={o.id} className="mb-2 rounded-lg border border-border p-3 text-sm">
            <div className="flex flex-wrap justify-between gap-2"><b dir="ltr">{o.symbol} · ${Number(o.amount_usd)} · {Number(o.coin_qty).toPrecision(6)}</b><span className="text-primary">{t(`coSt_${o.status}` as never)}</span></div>
            <p className="text-xs text-muted-foreground" dir="ltr">{o.method_id} · {new Date(o.created_at).toLocaleString()}</p>
            <p className="break-all text-xs" dir="ltr">→ {o.receive_wallet}</p>
            {o.tx_hash && <p className="break-all text-xs" dir="ltr">TX: {o.tx_hash}</p>}
            {o.receipt_reference && <p className="break-all text-xs" dir="ltr">{o.receipt_reference}</p>}
            {o.amount_due && <p dir="ltr">{o.amount_due} {o.pay_currency}</p>}
            <PrivateTradeReceipt path={o.receipt_path} />
            <BuySteps status={o.status} />
            <CryptoTradeConfirmation key={`${o.id}-${o.status}`} side="buy" id={o.id} status={o.status} currency={o.pay_currency ?? ''} due={o.amount_due} />
            {['pending_payment','awaiting_review'].includes(o.status) && <Button className="mt-2" size="sm" variant="outline" onClick={async () => { if(!window.confirm(t('coSt_cancelled')+'?')) return; const {error}=await supabase.from('crypto_orders').update({status:'cancelled'}).eq('id',o.id); if(error) toast.error(t('tradeError')); else await refresh(); }}>{t('coSt_cancelled')}</Button>}
            {o.payout_reference && <p className="mt-2 break-all" dir="ltr">{o.payout_reference}</p>}
          </div>
        ))}
      </section>

      <section>
        <h3 className="mb-3 font-bold">{t("admDevRequests")}</h3>
        {reqs.length === 0 && <p className="text-sm text-muted-foreground">—</p>}
        {reqs.map((r) => <DevReqRow key={r.id} r={r} label={(() => { const s = services.find((x) => x.id === r.service_id); return s ? (lang === "fa" ? s.name_fa : s.name_en) : r.service_id; })()} onDone={refresh} />)}
      </section>

      <section>
        <h3 className="mb-3 font-bold">{t("admDevServices")}</h3>
        {services.map((s) => <ServiceRow key={s.id} s={s} onDone={refresh} />)}
      </section>
    </div>
  );
}

function DevReqRow({ r, label, onDone }: { r: { id: string; details: string; network: string | null; budget_usd: number | null; contact: string; status: string; quote_usd: number | null; admin_note: string | null }; label: string; onDone: () => void }) {
  const { t } = useI18n();
  const [quote, setQuote] = useState(r.quote_usd?.toString() ?? "");
  const [note, setNote] = useState(r.admin_note ?? "");
  const save = async (status: string) => { const { error } = await supabase.from("dev_requests").update({ status, quote_usd: Number(quote) || null, admin_note: note || null }).eq("id", r.id); if (error) toast.error(error.message); else { toast.success("✓"); onDone(); } };
  return (
    <div className="mb-2 rounded-lg border border-border p-3 text-sm">
      <div className="flex justify-between"><b>{label}</b><span className="text-primary">{t(`bdSt_${r.status}` as never)}</span></div>
      <p className="mt-1 whitespace-pre-line">{r.details}</p>
      <p className="text-xs text-muted-foreground">{r.network} · {r.budget_usd ? `$${r.budget_usd}` : ""} · {r.contact}</p>
      <div className="mt-2 grid gap-2 sm:grid-cols-[120px_1fr]"><Input dir="ltr" placeholder="USD" value={quote} onChange={(e) => setQuote(e.target.value)} /><Input placeholder={t("bdNoteAdmin")} value={note} onChange={(e) => setNote(e.target.value)} /></div>
      <div className="mt-2 flex flex-wrap gap-2">{["quoted", "in_progress", "done", "rejected"].map((s) => <Button key={s} size="sm" variant="outline" onClick={() => save(s)}>{t(`bdSt_${s}` as never)}</Button>)}</div>
    </div>
  );
}

function ServiceRow({ s, onDone }: { s: { id: string; name_fa: string; price_from_usd: number | null; eta_days: string | null; active: boolean }; onDone: () => void }) {
  const { t } = useI18n();
  const [price, setPrice] = useState(s.price_from_usd?.toString() ?? "");
  const [eta, setEta] = useState(s.eta_days ?? "");
  const save = async (active = s.active) => { const { error } = await supabase.from("dev_services").update({ price_from_usd: Number(price) || null, eta_days: eta || null, active }).eq("id", s.id); if (error) toast.error(error.message); else { toast.success("✓"); onDone(); } };
  return (
    <div className="mb-2 grid items-center gap-2 rounded-lg border border-border p-3 text-sm sm:grid-cols-[1fr_110px_90px_auto_auto]">
      <b>{s.name_fa}</b>
      <Input dir="ltr" placeholder="USD" value={price} onChange={(e) => setPrice(e.target.value)} />
      <Input dir="ltr" placeholder={t("bdEta")} value={eta} onChange={(e) => setEta(e.target.value)} />
      <Button size="sm" onClick={() => save()}>{t("save" as never)}</Button>
      <Button size="sm" variant="outline" onClick={() => save(!s.active)}>{s.active ? t("hide" as never) : t("show" as never)}</Button>
    </div>
  );
}

const BUY_STEPS = ["pending_payment", "awaiting_review", "paid", "sent"] as const;
function BuySteps({ status }: { status: string }) {
  const { t } = useI18n();
  if (status === "cancelled") return null;
  const idx = BUY_STEPS.indexOf(status as (typeof BUY_STEPS)[number]);
  const labels = ["coStep_order", "coStep_tx", "coStep_paid", "coStep_sent"] as const;
  return (
    <ol className="mt-3 grid grid-cols-4 gap-1 text-[11px]">
      {labels.map((l, i) => (
        <li key={l} className={`rounded border px-1 py-1 text-center ${i <= idx ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground"}`}>{i + 1}. {t(l)}</li>
      ))}
    </ol>
  );
}
