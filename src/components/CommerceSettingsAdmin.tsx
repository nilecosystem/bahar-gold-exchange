import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useCommerce } from '@/lib/commerce';
import { DISPLAY_CURRENCIES, validConsultationUrl } from '@/lib/commerce-rules';
import { supabase } from '@/integrations/supabase/client';
import { useI18n } from '@/lib/i18n';
import { toast } from 'sonner';
export function CommerceSettingsAdmin() {
 const settings=useCommerce(); const {t}=useI18n(); const qc=useQueryClient(); const [url,setUrl]=useState<string|null>(null);
 const save=async(patch:Partial<typeof settings>)=>{ const {error}=await supabase.from('commerce_settings').upsert({...settings,...patch,updated_at:new Date().toISOString()}); if(error) toast.error(error.message); else { await qc.invalidateQueries({queryKey:['commerce-settings']}); toast.success(t('saved')); } };
 return <section className="space-y-3 border-b border-border pb-6"><h2 className="font-bold">{t('displayPrices')}</h2>
 <label className="flex items-center gap-2"><Checkbox checked={settings.usd_only} onCheckedChange={v=>save({usd_only:v===true})}/>{t('usdOnly')}</label>
 <div className="flex flex-wrap gap-4">{DISPLAY_CURRENCIES.map(c=><label key={c} className="flex items-center gap-2"><Checkbox disabled={settings.usd_only} checked={settings.currencies.includes(c)} onCheckedChange={v=>save({currencies:v===true?[...settings.currencies,c]:settings.currencies.filter(x=>x!==c)})}/>{c}</label>)}</div>
 <label className="block space-y-2">{t('consultUrl')}<Input value={url??settings.whatsapp_url} dir="ltr" onChange={e=>setUrl(e.target.value)}/></label><Button onClick={()=>{const v=url??settings.whatsapp_url;if(!validConsultationUrl(v)){toast.error(t('networkAssetInvalid'));return;}save({whatsapp_url:v});}}>{t('save')}</Button>
 <p className="text-sm text-muted-foreground">{t('providerAdvice')}</p><div className="flex gap-3"><Button variant="outline" asChild><a href="https://stripe.com/global" target="_blank" rel="noopener noreferrer">Stripe</a></Button><Button variant="outline" asChild><a href="https://nowpayments.io" target="_blank" rel="noopener noreferrer">NOWPayments</a></Button></div>
 </section>;
}