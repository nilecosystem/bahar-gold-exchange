import { ReceiptLink } from "@/components/payments/ReceiptUpload";
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useI18n } from '@/lib/i18n';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { canActivate } from '@/lib/commerce-rules';
import { toast } from 'sonner';
import { notifyInvestPaymentUpdate } from '@/lib/invest-email.functions';
import type { Database } from '@/integrations/supabase/types';
type Request = Database['public']['Tables']['invest_requests']['Row'];
export function InvestmentPaymentsAdmin() {
 const {t}=useI18n(); const {data:requests=[]}=useQuery({queryKey:['adm-invest-req'],queryFn:async()=>{const {data,error}=await supabase.from('invest_requests').select('*, invest_plans(name_fa,asset)').order('created_at',{ascending:false}).limit(200);if(error)throw error;return data??[];}});
 return <section className="space-y-3 border-b border-border pb-6"><h2 className="font-bold">{t('paymentReview')}</h2>{requests.map(r=><PaymentRow key={r.id} request={r}/>)}</section>;
}
function PaymentRow({request:r}:{request:Request}) {
 const {t,lang}=useI18n(); const qc=useQueryClient(); const [draft,setDraft]=useState({payment_method_id:r.payment_method_id??'',paid_amount:String(r.paid_amount??''),paid_asset:r.paid_asset??'',paid_network:r.paid_network??'',payment_reference:r.payment_reference??'',execution_reference:r.execution_reference??''});
 const {data:methods=[]}=useQuery({queryKey:['invest-payment-methods'],queryFn:async()=>{const {data,error}=await supabase.from('payment_methods').select('*').eq('enabled',true).eq('invest_enabled',true);if(error)throw error;return data??[];}});
 const {data:plan}=useQuery({queryKey:['invest-plan',r.plan_id],queryFn:async()=>(await supabase.from('invest_plans').select('active,name_en,name_fa').eq('id',r.plan_id).single()).data});
 const save=async(payment_status:string,status=r.status)=>{
   if(!window.confirm(t('confirmOrder')))return;
   const {error}=await supabase.from('invest_requests').update({...draft,payment_method_id:draft.payment_method_id||null,paid_amount:draft.paid_amount?Number(draft.paid_amount):null,payment_status,status,paid_at:payment_status==='verified'?(r.paid_at??new Date().toISOString()):null}).eq('id',r.id);
   if(error)return void toast.error(error.message);
   toast.success(t('saved'));qc.invalidateQueries({queryKey:['adm-invest-req']});qc.invalidateQueries({queryKey:['my-invest']});
   if(payment_status==='verified'||payment_status==='rejected'||status==='active'){
     try{const res=await notifyInvestPaymentUpdate({data:{id:r.id,origin:window.location.origin}});toast[res.emailed?'success':'warning'](t(res.emailed?'investEmailSent':'investEmailNotSent'));}
     catch{toast.warning(t('investEmailNotSent'));}
   }
 };
 return <details className="rounded-lg border border-border p-3"><summary className="cursor-pointer text-sm font-semibold">{lang==='fa'?plan?.name_fa:plan?.name_en} · {r.id.slice(0,8)} · {r.payment_status} · {t(`ivSt_${r.status}` as never)}</summary><div className="mt-3 grid gap-3 sm:grid-cols-2">
 {r.deposit_reference&&<div className="sm:col-span-2 space-y-1 border-b border-border pb-3"><b>{t('depositReported')}</b><p className="break-all" dir="ltr">{r.deposit_amount} · {r.deposit_reference}</p>{r.deposit_receipt_path&&<ReceiptLink path={r.deposit_receipt_path}/>}<p>{r.deposit_submitted_at?new Date(r.deposit_submitted_at).toLocaleString(lang):''}</p></div>}
 {r.deposit_expected_amount != null && <p className="sm:col-span-2" dir="ltr">{t('paymentDue')}: {r.deposit_expected_amount} {r.deposit_currency}</p>}
 <select aria-label={t('paymentMethods')} className="rounded border border-input bg-background p-2" value={draft.payment_method_id} onChange={e=>{const m=methods.find(x=>x.id===e.target.value);setDraft({...draft,payment_method_id:e.target.value,paid_asset:m?.asset??m?.currency??'',paid_network:m?.network??''});}}><option value="">{t('choosePayment')}</option>{methods.map(m=><option key={m.id} value={m.id}>{lang==='fa'?m.name_fa:m.name_en}</option>)}</select>
 {(['paid_amount','paid_asset','paid_network','payment_reference','execution_reference'] as const).map(key=><label key={key} className="space-y-1 text-sm">{t(key==='payment_reference'?'paymentRef':key==='execution_reference'?'executionRef':key==='paid_network'?'pmNetwork':key==='paid_asset'?'pmAsset':'ivMin')}<Input value={draft[key]} type={key==='paid_amount'?'number':'text'} onChange={e=>setDraft({...draft,[key]:e.target.value})}/></label>)}
 </div><div className="mt-3 flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={()=>save('awaiting')}>{t('awaitingPayment')}</Button><Button size="sm" onClick={()=>save('verified')}>{t('verifiedPayment')}</Button><Button size="sm" disabled={!canActivate(r.payment_status,draft.execution_reference,plan?.active??false)} onClick={()=>save('verified','active')}>{t('ivSt_active')}</Button><Button size="sm" variant="outline" onClick={()=>save('rejected','rejected')}>{t('ivSt_rejected')}</Button></div></details>;
}