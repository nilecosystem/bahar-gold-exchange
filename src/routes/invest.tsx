import { receiptFileError, uploadReceipt } from "@/lib/payments/receipts";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { useI18n, type DictKey } from "@/lib/i18n";
import { CommercePrice, Consultation } from '@/components/CommercePrice';
import { canSubmitDeposit } from '@/lib/commerce-rules';
import { submitInvestDeposit } from '@/lib/invest-email.functions';
import type { Database } from '@/integrations/supabase/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { InvestmentPlanArt } from '@/components/InvestmentPlanArt';
import { investmentQuote } from '@/lib/crypto-prices';

export const Route = createFileRoute("/invest")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Crypto Staking, Farming & Liquidity Plans | NileEcosystem.com" },
      { name: "description", content: "Explore staking, farming and V2/V3 liquidity plans on NILE Ecosystem. Rates are variable and not guaranteed; requests stay pending until verified." },
      { property: "og:title", content: "Crypto Staking, Farming & Liquidity Plans | NileEcosystem.com" },
      { property: "og:description", content: "Explore staking, farming and V2/V3 liquidity plans on NILE Ecosystem. Rates are variable and not guaranteed; requests stay pending until verified." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: InvestPage,
});

const INVEST_KINDS = ["staking", "farming", "lp_v3", "lp_v2"] as const;

function InvestPage() {
  const { t, lang } = useI18n();
  const {user}=useUser();
  const {data:mine=[]}=useQuery({queryKey:['my-invest',user?.id],enabled:!!user,queryFn:async()=>{const {data,error}=await supabase.from('invest_requests').select('*,invest_plans(name_en,name_fa)').order('created_at',{ascending:false});if(error)throw error;return data??[];}});
  const { data: plans = [], isLoading, error } = useQuery({ queryKey: ["invest-plans"], queryFn: async () => { const {data,error}=await supabase.from("invest_plans").select("*").eq("active", true).order("sort"); if(error) throw error; return data ?? []; } });
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-gold-gradient text-3xl font-extrabold">{t("ivTitle")}</h1>
      <p className="mt-2 text-sm leading-7 text-muted-foreground">{t("ivSub")}</p>
      {isLoading && <div className="mt-6 h-36 animate-pulse bg-muted" />}
      {error && <p className="mt-4 text-destructive">{t('tradeNoData')}</p>}
      <Tabs defaultValue="staking" className="mt-6">
        <TabsList className="grid h-auto w-full grid-cols-2 gap-1 sm:grid-cols-4">{INVEST_KINDS.map((k) => <TabsTrigger key={k} value={k}>{t(`ivK_${k}`)}</TabsTrigger>)}</TabsList>
        {INVEST_KINDS.map((k) => {
          const list = plans.filter((p) => p.kind === k);
          return (
            <TabsContent key={k} value={k}>
              <p className="mb-3 text-sm text-muted-foreground">{t(`ivD_${k}`)}</p>
              {list.length === 0 && <p className="rounded-lg border border-border bg-card/85 p-4 text-sm text-muted-foreground">{t("ivEmpty")}</p>}
              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">{list.map((p) => <PlanCard key={p.id} p={p} />)}</div>
            </TabsContent>
          );
        })}
      </Tabs>
      {mine.length > 0 && <section className="mt-10 border-t border-border pt-6"><h2 className="text-xl font-bold">{t('ivMyRequests')}</h2>{mine.map(r=><div key={r.id} className="mt-3 border-b border-border py-4 text-sm"><b>{lang==='fa'?r.invest_plans?.name_fa:r.invest_plans?.name_en}</b><p className="mt-2">{t(`ivSt_${r.status}` as DictKey)} · {r.payment_status === 'awaiting' ? t('depositPending') : r.payment_status}</p><InvestmentInstructions methodId={r.payment_method_id}/><InvestmentDeposit request={r}/></div>)}</section>}
      <p className="mt-6 text-xs leading-6 text-muted-foreground">{t("ivRisk")}</p>
    </main>
  );
}

type Plan = Database['public']['Tables']['invest_plans']['Row'];

function PlanCard({ p }: { p: Plan }) {
  const { t, lang } = useI18n();
  const { user } = useUser();
  const qc = useQueryClient();
  const [amt, setAmt] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const {data:rate}=useQuery({queryKey:['usd-rate'],queryFn:async()=>Number((await supabase.from('market').select('usd_rate').eq('id',1).single()).data?.usd_rate??0)});
  const submit = async () => {
    const a = Number(amt);
    if (!(a > 0) || (p.min_amount && a < Number(p.min_amount))) return void toast.error(t("ivBadAmt"));
    setBusy(true);
    const { error } = await supabase.from("invest_requests").insert({ plan_id: p.id, amount: a });
    setBusy(false);
    if (error) return void toast.error(error.message);
    toast.success(t("ivSent")); setAmt(""); setOpen(false); qc.invalidateQueries({ queryKey: ["my-invest"] });
  };
  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-card/85">
      <InvestmentPlanArt image={p.image_url} logo={p.logo_url} asset={p.asset} />
      <div className="flex flex-1 flex-col p-4">
       <p className="text-xs text-muted-foreground" dir="ltr">{p.asset} {p.platform ? `· ${p.platform}` : ''}</p>
       <h2 className="mt-2 font-bold leading-6">{lang === 'fa' ? p.name_fa : p.name_en}</h2>
       <dl className="mt-4 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-xs text-muted-foreground">{t('ivApy')}</dt><dd className="mt-1 text-xl font-bold text-primary" dir="ltr">{p.apy_pct != null ? `${p.apy_pct}%` : '—'}</dd></div><div><dt className="text-xs text-muted-foreground">{t('ivLock')}</dt><dd className="mt-1">{p.lock_days ? `${p.lock_days} ${t('days')}` : t('ivFlexible')}</dd></div></dl>
       {p.min_amount != null && <p className="mt-3 text-xs text-muted-foreground">{t('ivMin')}: <span dir="ltr">{p.min_amount} {p.asset}</span></p>}
       <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button className="mt-5 w-full" variant="outline">{t('ivDetails')}</Button></DialogTrigger><DialogContent className="max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>{lang==='fa'?p.name_fa:p.name_en}</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">{t('ivSource')}: {p.platform ?? '—'}</p>
        <p className="whitespace-pre-line text-sm leading-7">{(lang === 'fa' ? p.note_fa : p.note_en) || t(`ivDefault_${p.kind}` as DictKey)}</p>
        {p.apy_updated_at && <p className="text-xs text-muted-foreground">{t('ivRateDate')}: {new Date(p.apy_updated_at).toLocaleDateString(lang==='fa'?'fa-IR':'en-US')}</p>}
        <p className="text-xs leading-6 text-muted-foreground">{t('ivRisk')}</p><p className="text-xs leading-6 text-muted-foreground">{t('ivRequestOnly')}</p>
        {user ? <div className="space-y-3"><Label htmlFor={`plan-${p.id}`}>{t('ivAmount')} · {p.asset}</Label><Input id={`plan-${p.id}`} dir="ltr" type="number" min={p.min_amount??0} step="any" value={amt} onChange={e=>setAmt(e.target.value)} />{Number(amt)>0&&!p.kind.startsWith('lp_')&&<CommercePrice assetSymbol={p.asset} assetUnits={Number(amt)} usdRate={rate}/>}<Button className="w-full" disabled={busy||!Number.isFinite(Number(amt))||Number(amt)<=0} onClick={submit}>{t('ivJoin')}</Button></div> : <Button asChild><Link to="/auth">{t('signIn')}</Link></Button>}
        <Consultation investment />
       </DialogContent></Dialog>
      </div>
    </div>
  );
}

function InvestmentInstructions({methodId}:{methodId:string|null}) {
 const {lang}=useI18n();const {data:m}=useQuery({queryKey:['invest-method',methodId],enabled:!!methodId,queryFn:async()=>{if(!methodId)return null;return (await supabase.from('payment_methods').select('*').eq('id',methodId).maybeSingle()).data;}});
 if(!m||!m.enabled||!m.invest_enabled)return null;
 return <div className="mt-2 text-muted-foreground"><p>{lang==='fa'?m.instructions_fa:m.instructions_en}</p><p className="whitespace-pre-wrap break-all" dir="ltr">{m.wallet_address?`${m.asset} · ${m.network} · ${m.wallet_address}`:(m.kind==='bank_transfer'?(m.bank_details??''):`${m.recipient_card??''} · ${m.recipient_name??''}`)}</p></div>;
}

function InvestmentDeposit({ request: r }: { request: Database['public']['Tables']['invest_requests']['Row'] }) {
 const {t,lang}=useI18n(); const qc=useQueryClient();
 const [method,setMethod]=useState(r.payment_method_id??''); const [amount,setAmount]=useState(''); const [reference,setReference]=useState(''); const [file,setFile]=useState<File|null>(null); const [busy,setBusy]=useState(false);
 const {data:methods=[]}=useQuery({queryKey:['customer-invest-methods'],queryFn:async()=>{const {data,error}=await supabase.rpc('invest_payment_methods');if(error)throw error;return data??[];}});
 const {data:quote,error:quoteError}=useQuery({queryKey:['invest-payment-quote',r.id,method],enabled:!!method&&canSubmitDeposit(r.status,r.payment_status),refetchInterval:60_000,queryFn:async()=>{const {data,error}=await supabase.rpc('invest_payment_quote',{_id:r.id,_method:method});if(error)throw error;return investmentQuote(data);}});
 if(!canSubmitDeposit(r.status,r.payment_status))return null;
 const submit=async()=>{
   if(!Number.isFinite(Number(amount))||Number(amount)<=0||!reference.trim()||reference.length>200)return void toast.error(t('gwRequired'));
   if(file){const bad=receiptFileError(file);if(bad)return void toast.error(t(bad));}
   setBusy(true);
   let res: { emailed: boolean } | undefined;
   try{res=await submitInvestDeposit({data:{id:r.id,method,amount:Number(amount),reference:reference.trim(),origin:window.location.origin}});}
   catch(e){setBusy(false);return void toast.error(e instanceof Error?e.message:String(e));}
   if(file){try{const path=await uploadReceipt(file);const {error}=await supabase.rpc('attach_invest_receipt',{_id:r.id,_path:path});if(error)throw error;setFile(null);}catch(e){toast.error(e instanceof Error?e.message:String(e));}}
   setBusy(false);
   toast.success(t('depositPending'));if(res?.emailed)toast.success(t('depositEmailSent'));setReference('');qc.invalidateQueries({queryKey:['my-invest']});qc.invalidateQueries({queryKey:['adm-invest-req']});
 };
 return <div className="mt-4 space-y-3 max-w-xl">
   <p className="text-xs leading-6 text-muted-foreground">{t('depositNotice')}</p>
   {methods.length===0?<p>{t('depositNoMethod')}</p>:<>
    <select aria-label={t('paymentMethods')} value={method} onChange={e=>setMethod(e.target.value)} className="w-full rounded-md border border-input bg-background p-2"><option value="">{t('choosePayment')}</option>{methods.map(m=><option key={m.id} value={m.id}>{lang==='fa'?m.name_fa:m.name_en} · {m.asset??m.currency} {m.network??''}</option>)}</select>
    {method!==r.payment_method_id&&<InvestmentInstructions methodId={method}/>}
    {quote && <div className="border-s-2 border-primary ps-3"><p className="text-xs text-muted-foreground">{t('paymentDue')}</p><p className="font-bold text-primary" dir="ltr">{quote.amount_due.toLocaleString('en-US',{maximumFractionDigits:12})} {quote.currency}</p></div>}
    {quoteError && <p className="text-sm text-destructive">{t('paymentQuoteMissing')}</p>}
    <label className="block space-y-1">{t('depositAmount')}<Input type="number" min="0" step="any" value={amount} onChange={e=>setAmount(e.target.value)}/></label>
    <label className="block space-y-1">{t('depositReference')}<Input dir="ltr" maxLength={200} value={reference} onChange={e=>setReference(e.target.value)}/></label>
    <label className="block space-y-1">{t('receiptFile')}<Input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={e=>setFile(e.target.files?.[0]??null)}/></label>
    <Button disabled={busy||!method||!quote} onClick={submit}>{t('depositSubmit')}</Button>
   </>}
   {r.deposit_reference&&<p className="break-all text-xs" dir="ltr">{r.deposit_amount} · {r.deposit_reference}</p>}
   <p className="text-xs text-muted-foreground">{t('depositEmailInfo')}</p>
 </div>;
}
