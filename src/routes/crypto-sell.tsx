import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { formatMoney, useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/crypto-sell")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Sell Crypto for Toman | NileEcosystem.com" },
      { name: "description", content: "Submit a request to sell your crypto and receive toman to your bank account (IBAN) after review." },
      { property: "og:title", content: "Sell Crypto for Toman | NileEcosystem.com" },
      { property: "og:description", content: "Submit a request to sell your crypto and receive toman to your bank account (IBAN) after review." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SellPage,
});

function SellPage() {
  const { t, lang } = useI18n();
  const { user } = useUser();
  const qc = useQueryClient();
  const [f, setF] = useState({ symbol: "USDT", network: "TRC20", qty: "", sheba: "" });
  const [busy, setBusy] = useState(false);
  const { data: rate = 0 } = useQuery({ queryKey: ["usd-rate"], queryFn: async () => Number((await supabase.from("market").select("usd_rate").eq("id", 1).single()).data?.usd_rate ?? 0) });
  const { data: coins = [] } = useQuery({ queryKey: ["sell-coins"], queryFn: async () => (await supabase.from("crypto_assets").select("symbol,price_usd").eq("enabled", true).not("price_usd", "is", null).order("sort").limit(1000)).data ?? [] });
  const { data: mine = [] } = useQuery({ queryKey: ["my-sells", user?.id], enabled: !!user, refetchInterval: 30_000, queryFn: async () => (await supabase.from("crypto_sells").select("*").order("created_at", { ascending: false })).data ?? [] });
  const price = Number(coins.find((c) => c.symbol === f.symbol.toUpperCase())?.price_usd ?? 0);
  const est = Math.round((Number(f.qty) || 0) * price * rate / 1000) * 1000;

  const submit = async () => {
    setBusy(true);
    const { error } = await supabase.rpc("place_crypto_sell", { _symbol: f.symbol.toUpperCase().trim(), _network: f.network, _qty: Number(f.qty), _sheba: f.sheba });
    setBusy(false);
    if (error) return void toast.error(t(`csErr_${error.message}` as never) || error.message);
    toast.success(t("csSent")); setF({ ...f, qty: "" });
    qc.invalidateQueries({ queryKey: ["my-sells"] });
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-gold-gradient text-3xl font-extrabold">{t("csTitle")}</h1>
      <ol className="mt-3 list-decimal space-y-1 ps-5 text-sm text-muted-foreground">
        <li>{t("csStep1")}</li><li>{t("csStep2")}</li><li>{t("csStep3")}</li><li>{t("csStep4")}</li>
      </ol>
      <section className="mt-6 rounded-xl border border-border bg-card/85 p-5 backdrop-blur">
        {!user ? (<div className="text-sm"><p>{t("cbSignIn")}</p><Button className="mt-2" asChild><Link to="/auth">{t("signIn")}</Link></Button></div>) : (
          <div className="grid gap-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <div><Label htmlFor="cs-coin">{t("cryptoCoin")}</Label><Input id="cs-coin" dir="ltr" list="sell-coins" value={f.symbol} onChange={(e) => setF({ ...f, symbol: e.target.value })} />
                <datalist id="sell-coins">{coins.map((c) => <option key={c.symbol} value={c.symbol} />)}</datalist></div>
              <div><Label htmlFor="cs-net">{t("bdNetwork")}</Label><Input id="cs-net" dir="ltr" value={f.network} onChange={(e) => setF({ ...f, network: e.target.value })} placeholder="TRC20 / BEP20 / ERC20" /></div>
              <div><Label htmlFor="cs-qty">{t("csQty")}</Label><Input id="cs-qty" dir="ltr" type="number" value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} /></div>
            </div>
            <div><Label htmlFor="cs-sheba">{t("csSheba")}</Label><Input id="cs-sheba" dir="ltr" value={f.sheba} onChange={(e) => setF({ ...f, sheba: e.target.value })} placeholder="IR000000000000000000000000" /></div>
            {price > 0 && est > 0 && <p className="text-sm">{t("csEst")}: <b className="text-primary">{formatMoney(est, lang)}</b> <span className="text-xs text-muted-foreground" dir="ltr">(${price})</span></p>}
            <Button disabled={busy || !f.qty || !f.sheba} onClick={submit}>{t("csSubmit")}</Button>
          </div>
        )}
      </section>
      {mine.length > 0 && (
        <section className="mt-8 space-y-3">
          <h2 className="font-bold">{t("csMine")}</h2>
          {mine.map((s) => <SellRow key={s.id} s={s} />)}
        </section>
      )}
      <p className="mt-6 text-xs text-muted-foreground">{t("csNote")}</p>
    </main>
  );
}

type Sell = { id: string; symbol: string; network: string; coin_qty: number; payout_toman: number; status: string; deposit_address: string | null; tx_hash: string | null; bank_ref: string | null; admin_note: string | null };

function SellRow({ s }: { s: Sell }) {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const [tx, setTx] = useState("");
  const send = async () => {
    const { error } = await supabase.rpc("submit_sell_tx", { _id: s.id, _tx: tx });
    if (error) return void toast.error(t(`csErr_${error.message}` as never) || error.message);
    toast.success(t("cbTxSent")); qc.invalidateQueries({ queryKey: ["my-sells"] });
  };
  return (
    <div className="rounded-lg border border-border bg-card p-3 text-sm">
      <div className="flex justify-between"><b dir="ltr">{s.coin_qty} {s.symbol} · {s.network}</b><span className="text-primary">{t(`csSt_${s.status}` as never)}</span></div>
      <p className="mt-1">{t("csEst")}: {formatMoney(Number(s.payout_toman), lang)}</p>
      {s.status === "accepted" && s.deposit_address && (
        <div className="mt-3 rounded-lg border border-primary/40 p-3">
          <p>{t("csDepositTo")}</p>
          <div className="mt-1 flex items-center gap-2"><code className="break-all text-xs" dir="ltr">{s.deposit_address}</code>
            <Button size="icon" variant="ghost" onClick={() => { navigator.clipboard.writeText(s.deposit_address ?? ""); toast.success(t("copied")); }}><Copy className="size-4" /></Button></div>
          <Label htmlFor={`tx-${s.id}`} className="mt-3 block">{t("cbTx")}</Label>
          <div className="mt-1 flex gap-2"><Input id={`tx-${s.id}`} dir="ltr" value={tx} onChange={(e) => setTx(e.target.value)} /><Button disabled={tx.trim().length < 10} onClick={send}>{t("cbSendTx")}</Button></div>
        </div>
      )}
      {s.tx_hash && <p className="mt-1 break-all text-xs text-muted-foreground" dir="ltr">TX: {s.tx_hash}</p>}
      {s.bank_ref && <p className="mt-1 text-xs">{t("csBankRef")}: <span dir="ltr">{s.bank_ref}</span></p>}
      {s.admin_note && <p className="mt-1 text-xs text-muted-foreground">{s.admin_note}</p>}
    </div>
  );
}
