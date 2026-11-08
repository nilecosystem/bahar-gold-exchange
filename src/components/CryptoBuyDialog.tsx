import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { formatMoney, useI18n } from "@/lib/i18n";

type Order = { id: string; amount_usd: number; coin_qty: number; method_id: string };

export function CryptoBuyDialog({ symbol, priceUsd, rate }: { symbol: string; priceUsd: number; rate: number }) {
  const { t, lang } = useI18n();
  const { user } = useUser();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("50");
  const [wallet, setWallet] = useState("");
  const [method, setMethod] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [tx, setTx] = useState("");
  const [busy, setBusy] = useState(false);
  const { data: methods = [] } = useQuery({
    queryKey: ["crypto-methods"], enabled: open,
    queryFn: async () => (await supabase.from("payment_methods").select("id,name_fa,name_en,asset,network,wallet_address,min_kyc_level,instructions_fa,instructions_en").eq("enabled", true).eq("kind", "crypto").order("sort")).data ?? [],
  });
  const amt = Number(amount) || 0;
  const { data: assetPrices = {} } = useQuery({
    queryKey: ["asset-prices"], enabled: open,
    queryFn: async () => Object.fromEntries(((await supabase.from("crypto_assets").select("symbol,price_usd").in("symbol", ["BTC", "SOL", "ETH", "BNB", "TRX"])).data ?? []).map((r) => [r.symbol, Number(r.price_usd)])) as Record<string, number>,
  });
  const sel = methods.find((m) => m.id === (order?.method_id ?? method));

  const place = async () => {
    setBusy(true);
    const { data, error } = await supabase.rpc("place_crypto_order", { _symbol: symbol, _amount_usd: amt, _method_id: method, _receive_wallet: wallet });
    setBusy(false);
    if (error) return void toast.error(t(`cbErr_${error.message}` as never) || error.message);
    setOrder(data as unknown as Order);
  };
  const sendTx = async () => {
    if (!order || tx.trim().length < 10) return;
    setBusy(true);
    const { error } = await supabase.rpc("submit_crypto_tx", { _id: order.id, _tx: tx });
    setBusy(false);
    if (error) return void toast.error(error.message);
    toast.success(t("cbTxSent"));
    setOpen(false); setOrder(null); setTx("");
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setOrder(null); }}>
      <DialogTrigger asChild><Button size="sm" variant="gold">{t("cryptoBuy")}</Button></DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{t("cbTitle")} <span dir="ltr">{symbol}</span></DialogTitle></DialogHeader>
        {!user ? (
          <div className="space-y-3 text-sm"><p>{t("cbSignIn")}</p><Button asChild><Link to="/auth">{t("signIn" as never)}</Link></Button></div>
        ) : !order ? (
          <div className="space-y-4 text-sm">
            <div><Label>{t("cbAmount")}</Label><Input type="number" min={1} dir="ltr" value={amount} onChange={(e) => setAmount(e.target.value)} />
              <p className="mt-1 text-xs text-muted-foreground" dir="ltr">≈ {priceUsd > 0 ? (amt / priceUsd).toPrecision(6) : "—"} {symbol}</p>
              {rate > 0 && <p className="text-xs text-muted-foreground">{t("toman")}: {formatMoney(Math.round(amt * (rate + 20000)), lang)}</p>}
            </div>
            <div><Label>{t("cbWallet")}</Label><Input dir="ltr" value={wallet} onChange={(e) => setWallet(e.target.value)} placeholder="0x… / T…" /></div>
            <div className="space-y-2"><Label>{t("cbMethod")}</Label>
              {methods.length === 0 && <p className="text-xs text-muted-foreground">{t("cbNoMethods")}</p>}
              {methods.map((m) => (
                <button type="button" key={m.id} onClick={() => setMethod(m.id)} className={`w-full rounded-lg border p-3 text-start ${method === m.id ? "border-primary bg-primary/10" : "border-border"}`}>
                  <div className="font-bold">{lang === "fa" ? m.name_fa : m.name_en}</div>
                  <div className="text-xs text-muted-foreground" dir="ltr">{m.asset} · {m.network}</div>
                </button>
              ))}
            </div>
            <Button className="w-full" disabled={busy || !method || amt < 1 || wallet.trim().length < 10} onClick={place}>{t("cbPlace")}</Button>
          </div>
        ) : (
          <div className="space-y-4 text-sm">
            <p>{t("cbPayTo")}</p>
            <div className="rounded-lg border border-primary/40 bg-card p-3">
              <p className="font-bold" dir="ltr">{(() => { const a = sel?.asset ?? ""; const stable = ["USDT", "USDC", "EURT"].includes(a); const px = assetPrices[a]; const v = stable ? Number(order.amount_usd) : px ? Number(order.amount_usd) / px : 0; return stable ? v.toLocaleString("en-US") : v ? v.toPrecision(6) : `$${order.amount_usd}`; })()} {sel?.asset} · {sel?.network}</p>
              <div className="mt-2 flex items-center gap-2"><code className="break-all text-xs" dir="ltr">{sel?.wallet_address}</code>
                <Button size="icon" variant="ghost" onClick={() => { navigator.clipboard.writeText(sel?.wallet_address ?? ""); toast.success(t("copied" as never)); }}><Copy className="size-4" /></Button></div>
              {(lang === "fa" ? sel?.instructions_fa : sel?.instructions_en) && <p className="mt-2 text-xs text-muted-foreground">{lang === "fa" ? sel?.instructions_fa : sel?.instructions_en}</p>}
            </div>
            <div><Label>{t("cbTx")}</Label><Input dir="ltr" value={tx} onChange={(e) => setTx(e.target.value)} /></div>
            <Button className="w-full" disabled={busy || tx.trim().length < 10} onClick={sendTx}>{t("cbSendTx")}</Button>
            <p className="text-xs text-muted-foreground">{t("cbReview")}</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
