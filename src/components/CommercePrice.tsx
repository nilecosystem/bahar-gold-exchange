import { useQuery } from '@tanstack/react-query';
import { useCommerce } from '@/lib/commerce';
import { equivalent, visibleCurrencies, validConsultationUrl } from '@/lib/commerce-rules';
import { useI18n, formatMoney } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { MessageCircle } from 'lucide-react';

type Quote = { units_per_usd: number; quoted_at: string };
export function CommercePrice({ usd, toman, assetUnits, assetSymbol, usdRate }: { usd?: number | null | undefined; toman?: number | undefined; assetUnits?: number | undefined; assetSymbol?: string | undefined; usdRate?: number | undefined }) {
  const settings = useCommerce();
  const { t, lang } = useI18n();
  const { data: quotes = {} } = useQuery({ queryKey: ['display-quotes'], queryFn: async () => {
    const res = await fetch('/api/public/display-quotes');
    if (!res.ok) throw new Error(await res.text());
    return await res.json() as Record<string,Quote>;
  }, refetchInterval: 60000 });
  const units = visibleCurrencies(settings.usd_only, settings.currencies);
  const assetQuote=assetSymbol?quotes[assetSymbol]:undefined;
  const resolvedUsd=assetUnits!=null&&assetQuote&&Date.now()-Date.parse(assetQuote.quoted_at)<10*60000?assetUnits/assetQuote.units_per_usd:usd;
  const resolvedToman=toman??(resolvedUsd!=null&&usdRate&&usdRate>0?resolvedUsd*(usdRate+20000):undefined);
  return <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs tabular text-primary" aria-label={t('displayPrices')}>
    {units.map(unit => {
      let value: number | null = null;
      if (unit === 'USD') value = resolvedUsd ?? null;
      else if (unit === 'TOMAN' || unit === 'IRR') value = resolvedToman == null ? null : resolvedToman * (unit === 'IRR' ? 10 : 1);
      else { const quote = quotes[unit]; if (resolvedUsd != null && quote && Date.now()-Date.parse(quote.quoted_at)< (['BTC','TRX','XRP','USDT'].includes(unit)?10*60000:3*86400000)) value=equivalent(resolvedUsd,quote.units_per_usd); }
      return <span key={unit} dir="ltr" title={quotes[unit]?.quoted_at}>{value == null ? '—' : unit === 'BTC' || unit === 'TRX' || unit === 'XRP' ? value.toLocaleString('en-US',{maximumFractionDigits:8}) : formatMoney(Number(value.toFixed(2)),lang)} {unit === 'TOMAN' ? t('toman') : unit}</span>;
    })}
  </div>;
}
export function Consultation({ investment=false }: { investment?: boolean }) {
  const { t }=useI18n(); const settings=useCommerce();
  if (!validConsultationUrl(settings.whatsapp_url)) return null;
  return <Button variant="ghost" size="sm" className="mt-2" asChild><a href={settings.whatsapp_url} target="_blank" rel="noopener noreferrer"><MessageCircle className="size-4"/>{t(investment?'consultInvest':'consultBuy')}</a></Button>;
}