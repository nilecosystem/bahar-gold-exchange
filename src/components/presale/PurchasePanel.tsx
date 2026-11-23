import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Calculator, Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { useI18n, type DictKey } from "@/lib/i18n";
import { countryName } from "@/lib/tokens";
import { divDecimal, formatAmount, isLive, mulDecimal, qtyProblem, subDecimal, toDecString, type PublicCampaign, type PublicPhase } from "@/lib/presale";
import { presaleErrorKey } from "@/lib/presale";

/** Calculator plus order request. Prices and limits come from the phase; the database re-checks everything when the order is placed. */
export function PurchasePanel({ data, phase }: { data: PublicCampaign; phase: PublicPhase | null }) {
  const { t, lang } = useI18n();
  const { user } = useUser();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { campaign: c, token } = data;
  const [mode, setMode] = useState<"tokens" | "amount">("tokens");
  const [input, setInput] = useState("");
  const [method, setMethod] = useState("");
  const [country, setCountry] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const idem = useRef<string | null>(null);
  const price = phase?.price_per_token != null ? toDecString(phase.price_per_token) : null;
  const remaining = phase?.allocation != null ? subDecimal(toDecString(phase.allocation), toDecString(phase.sold)) : null;
  const raw = input.replace(/[,\s]/g, "");
  const qty = !price || !raw ? "" : mode === "tokens" ? raw : divDecimal(raw, price, token.decimals) ?? "";
  const total = price && qty ? mulDecimal(qty, price) : null;
  const problem = qty ? qtyProblem(qty, { decimals: token.decimals, min: phase?.min_purchase, max: phase?.max_purchase, remaining }) : null;
  const live = !!phase && isLive(c.status, c.starts_at, c.ends_at) && isLive(phase.status, phase.starts_at, phase.ends_at);
  const reason: DictKey | null = !data.sales_enabled ? "slBuySalesOff" : !live ? "slBuyNotLive" : !phase?.methods.length ? "slBuyNoMethods" : !data.countries.length ? "slBuyNoCountries" : null;
  const submit = async () => {
    if (!phase || !qty || problem || !method || !country || !agree) { toast.error(t("slBuyIncomplete")); return; }
    idem.current ??= crypto.randomUUID();
    setBusy(true);
    const { error } = await supabase.rpc("place_presale_order", { _phase: phase.id, _qty: qty as unknown as number /* exact decimal string; PostgreSQL parses it as numeric */, _method: method, _country: country, _idempotency: idem.current });
    setBusy(false);
    if (error) { toast.error(t(presaleErrorKey(error.message))); return; }
    idem.current = null;
    toast.success(t("slOrderPlaced"));
    qc.invalidateQueries({ queryKey: ["presale"] });
    navigate({ to: "/my-presale" });
  };
  return (
    <div className="glass space-y-4 rounded-2xl border border-primary/40 p-5">
      <h3 className="flex items-center gap-2 text-lg font-bold"><Calculator className="size-5 text-primary" />{t("slCalculator")}</h3>
      {!price ? <p className="text-sm text-muted-foreground">{t("slPriceNotSet")}</p> : (
        <>
          <div className="flex gap-2 text-sm" role="radiogroup" aria-label={t("slCalcMode")}>
            {(["tokens", "amount"] as const).map((m) => (
              <Button key={m} type="button" size="sm" role="radio" aria-checked={mode === m} variant={mode === m ? "gold" : "outline"} onClick={() => { setMode(m); setInput(""); }}>
                {m === "tokens" ? `${t("slByTokens")} (${token.symbol})` : `${t("slByAmount")} (${c.price_currency})`}
              </Button>
            ))}
          </div>
          <div className="space-y-1">
            <Label htmlFor="calc-in">{mode === "tokens" ? `${t("slQty")} (${token.symbol})` : `${t("slAmount")} (${c.price_currency})`}</Label>
            <Input id="calc-in" dir="ltr" inputMode="decimal" value={input} onChange={(e) => setInput(e.target.value)} placeholder="0" />
          </div>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <dt className="text-muted-foreground">{t("slPricePerToken")}</dt><dd dir="ltr" className="text-end font-semibold">{formatAmount(price, lang, 18)} {c.price_currency}</dd>
            <dt className="text-muted-foreground">{t("slEstTokens")}</dt><dd dir="ltr" className="text-end font-semibold">{qty ? formatAmount(qty, lang, token.decimals) : "—"} {token.symbol}</dd>
            <dt className="text-muted-foreground">{t("slEstTotal")}</dt><dd dir="ltr" className="text-end font-semibold">{total ? formatAmount(total, lang, 18) : "—"} {c.price_currency}</dd>
            {phase?.min_purchase != null && <><dt className="text-muted-foreground">{t("slMinPurchase")}</dt><dd dir="ltr" className="text-end">{formatAmount(phase.min_purchase, lang)} {token.symbol}</dd></>}
            {phase?.max_purchase != null && <><dt className="text-muted-foreground">{t("slMaxPurchase")}</dt><dd dir="ltr" className="text-end">{formatAmount(phase.max_purchase, lang)} {token.symbol}</dd></>}
            {phase?.per_user_max != null && <><dt className="text-muted-foreground">{t("slPerUserMax")}</dt><dd dir="ltr" className="text-end">{formatAmount(phase.per_user_max, lang)} {token.symbol}</dd></>}
          </dl>
          {problem && <p className="text-sm text-destructive">{t(`slQty_${problem}` as DictKey)}</p>}
          <p className="text-xs text-muted-foreground">{t("slCalcNote")}</p>
        </>
      )}
      {reason ? (
        <p className="flex items-start gap-2 rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground"><Lock className="mt-0.5 size-4 shrink-0" />{t(reason)}</p>
      ) : !user ? (
        <Button variant="gold" className="w-full" asChild><Link to="/auth">{t("slSignInToBuy")}</Link></Button>
      ) : (
        <div className="space-y-3 border-t border-border pt-3">
          <div className="space-y-1">
            <Label htmlFor="buy-method">{t("slPaymentMethod")}</Label>
            <select id="buy-method" className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm" value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="">—</option>
              {phase!.methods.map((m) => <option key={m.id} value={m.id}>{lang === "fa" ? m.name_fa : m.name_en}{m.network ? ` · ${m.network}` : ""}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="buy-country">{t("slYourCountry")}</Label>
            <select id="buy-country" className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm" value={country} onChange={(e) => setCountry(e.target.value)}>
              <option value="">—</option>
              {data.countries.map((cc) => <option key={cc} value={cc}>{countryName(cc, lang)}</option>)}
            </select>
            <p className="text-xs text-muted-foreground">{t("slCountryDeclare")}</p>
          </div>
          <label className="flex items-start gap-2 text-sm"><Checkbox checked={agree} onCheckedChange={(v) => setAgree(v === true)} className="mt-0.5" />{t("slAgree")}</label>
          <Button variant="gold" className="w-full" disabled={busy || !qty || !!problem || !method || !country || !agree} onClick={submit}>
            {busy && <Loader2 className="animate-spin" />}{t("slPlaceOrder")}
          </Button>
          <p className="text-xs text-muted-foreground">{t("slOrderNote")}</p>
        </div>
      )}
    </div>
  );
}
