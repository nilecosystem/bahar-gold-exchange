import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { formatMoney, useI18n } from "@/lib/i18n";
import { txExplorerUrl } from "@/lib/explorer";
import { CryptoTradeConfirmation, PrivateTradeReceipt } from './CryptoTradeEvidence';
import { rialSettlement } from '@/lib/crypto-prices';

type Row = { id: string; symbol: string; network: string; coin_qty: number; price_usd: number; payout_toman: number; sheba: string; deposit_address: string | null; tx_hash: string | null; bank_ref: string | null; admin_note: string | null; status: string; created_at: string; receipt_path: string | null; payout_bank:string|null };

export function CryptoSellsAdmin() {
  const { t } = useI18n();
  const { data = [] } = useQuery({ queryKey: ["adm-sells"], refetchInterval: 30_000, queryFn: async () => (await supabase.from("crypto_sells").select("*").order("created_at", { ascending: false }).limit(200)).data ?? [] });
  const { data: wallets = [] } = useQuery({ queryKey: ["adm-wallets"], queryFn: async () => (await supabase.from("payment_methods").select("network,asset,wallet_address").eq("kind", "crypto").eq("enabled", true)).data ?? [] });
  const pending = data.filter((r) => r.status === "verified").length;
  return (
    <section>
      <h3 className="mb-1 font-bold">{t("admSells")}</h3>
      {pending > 0 && <p className="mb-3 rounded-lg border border-primary/50 bg-primary/10 p-2 text-sm text-primary">{t("admSellsPayNow").replace("{n}", String(pending))}</p>}
      {data.length === 0 && <p className="text-sm text-muted-foreground">—</p>}
      {data.map((r) => <SellAdminRow key={r.id + defaultWallet(wallets, r.network, r.symbol)} r={r} suggest={defaultWallet(wallets, r.network, r.symbol)} />)}
    </section>
  );
}

function defaultWallet(ws: { network: string | null; asset: string | null; wallet_address: string | null }[], net: string, sym: string) {
  const n = net.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const hit = ws.find((w) => (w.network ?? "").toUpperCase().replace(/[^A-Z0-9]/g,'') === n && w.asset === sym.toUpperCase());
  return hit?.wallet_address ?? "";
}

function SellAdminRow({ r, suggest }: { r: Row; suggest: string }) {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const [addr, setAddr] = useState(r.deposit_address ?? suggest);
  const [note, setNote] = useState(r.admin_note ?? "");
  const upd = async (patch: Record<string, unknown>) => {
    const { error } = await supabase.from("crypto_sells").update({ ...patch, admin_note: note || null, updated_at: new Date().toISOString() }).eq("id", r.id);
    if (error) toast.error(error.message); else { toast.success("✓"); qc.invalidateQueries({ queryKey: ["adm-sells"] }); }
  };
  return (
    <div className="mb-3 rounded-lg border border-border p-3 text-sm">
      <div className="flex flex-wrap justify-between gap-2"><b dir="ltr">{r.coin_qty} {r.symbol} · {r.network} · ${r.price_usd}</b><span className="text-primary">{t(`csSt_${r.status}` as never)}</span></div>
      <p className="mt-1">{t("csEst")}: {formatMoney(rialSettlement(Number(r.payout_toman)), lang)} {t('rial')} · {r.payout_bank} · <span dir="ltr">{r.sheba}</span></p>
      <p className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString()}</p>
      <Input className="mt-2" placeholder={t("bdNoteAdmin")} value={note} onChange={(e) => setNote(e.target.value)} />

      {r.status === "requested" && (
        <div className="mt-2 grid gap-2">
          <Input dir="ltr" placeholder={t("admSellAddr")} value={addr} onChange={(e) => setAddr(e.target.value)} />
          <div className="flex gap-2">
            <Button size="sm" disabled={addr.trim().length < 10} onClick={() => upd({ status: "accepted", deposit_address: addr.trim() })}>{t("admSellAccept")}</Button>
            <Button size="sm" variant="outline" onClick={() => upd({ status: "rejected" })}>{t("bdSt_rejected")}</Button>
          </div>
        </div>
      )}

      {r.tx_hash && (
        <p className="mt-2 break-all text-xs" dir="ltr">TX: {r.tx_hash} <a className="inline-flex items-center gap-1 text-primary underline" href={txExplorerUrl(r.network, r.tx_hash)} target="_blank" rel="noopener noreferrer">{t("admSellCheck")}<ExternalLink className="size-3" /></a></p>
      )}
      <PrivateTradeReceipt path={r.receipt_path} />
      {r.status === "deposited" && (
        <div className="mt-2 flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => upd({ status: "accepted", tx_hash: null })}>{t("admSellTxBad")}</Button>
        </div>
      )}
      <CryptoTradeConfirmation key={`${r.id}-${r.status}`} side="sell" id={r.id} status={r.status} currency={r.symbol} due={r.coin_qty} />
      {r.bank_ref && <p className="mt-2 break-all" dir="ltr">{r.bank_ref}</p>}
    </div>
  );
}
