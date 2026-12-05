import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { formatMoney, useI18n } from "@/lib/i18n";
import { CryptoBuyOrderDetails, type CryptoBuyOrder } from './CryptoBuyOrders';


export function CryptoBuyDialog({ symbol, priceUsd, rate }: { symbol: string; priceUsd: number; rate: number }) {
  const { t, lang } = useI18n();
  const { user } = useUser();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("50");
  const [wallet, setWallet] = useState("");
  const [method, setMethod] = useState("");
  const [order, setOrder] = useState<CryptoBuyOrder | null>(null);
  const [busy, setBusy] = useState(false);
  const { data: methods = [] } = useQuery({
    queryKey: ["crypto-methods"], enabled: open && !!user,
    queryFn: async () => { const { data, error } = await supabase.rpc('crypto_checkout_methods'); if(error) throw error; return data ?? []; },
  });
  const amt = Number(amount) || 0;

  const place = async () => {
    setBusy(true);
    const { data, error } = await supabase.rpc("place_crypto_order", { _symbol: symbol, _amount_usd: amt, _method_id: method, _receive_wallet: wallet });
    setBusy(false);
    if (error) return void toast.error(t(`cbErr_${error.message}` as never) || error.message);
    setOrder(data);
    await qc.invalidateQueries({queryKey:['my-crypto-orders']});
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
                <Button type="button" variant="outline" key={m.id} onClick={() => setMethod(m.id)} className={`h-auto w-full flex-col items-start whitespace-normal p-3 text-start ${method === m.id ? "border-primary bg-primary/10" : "border-border"}`}>
                  <div className="font-bold">{lang === "fa" ? m.name_fa : m.name_en}</div>
                  <div className="text-xs text-muted-foreground" dir="ltr">{m.asset ?? m.currency} {m.network}</div>
                </Button>
              ))}
            </div>
            <Button className="w-full" disabled={busy || !method || amt < 1 || wallet.trim().length < 10} onClick={place}>{t("cbPlace")}</Button>
          </div>
        ) : (
          <CryptoBuyOrderDetails order={order} />
        )}
      </DialogContent>
    </Dialog>
  );
}
