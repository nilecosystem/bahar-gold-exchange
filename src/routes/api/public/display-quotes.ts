import { createFileRoute } from '@tanstack/react-router';
export const Route = createFileRoute('/api/public/display-quotes')({ staticData: { sitemap: false }, server: { handlers: { GET: async () => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: stored, error } = await supabaseAdmin.from('currency_quotes').select('*');
  if(error) return Response.json({error:error.message},{status:500});
  const fiat = (stored ?? []).filter(q => ['EUR','GBP','AED'].includes(q.symbol));
  if(fiat.length !==3 || fiat.some(q=>Date.now()-Date.parse(q.quoted_at)>6*3600000)) {
    try {
      const res=await fetch('https://open.er-api.com/v6/latest/USD',{signal:AbortSignal.timeout(5000)});
      if(!res.ok) throw new Error(`FX source [${res.status}]: ${await res.text()}`);
      const body=await res.json() as { result:string; time_last_update_unix:number; rates:Record<string,number> };
      if(body.result!=='success'||!Number.isFinite(body.time_last_update_unix)) throw new Error('Invalid FX response');
      const rows=['EUR','GBP','AED'].map(symbol=>({symbol, units_per_usd:body.rates[symbol]??0,source:'ExchangeRate-API USD reference',quoted_at:new Date(body.time_last_update_unix*1000).toISOString()}));
      if(rows.some(q=>!Number.isFinite(q.units_per_usd)||q.units_per_usd<=0)) throw new Error('Missing FX quote');
      const {error:writeError}=await supabaseAdmin.from('currency_quotes').upsert(rows); if(writeError) throw writeError;
    } catch(e) { console.error('Display quote refresh failed',e); }
  }
  const { data: final, error:finalError } = await supabaseAdmin.from('currency_quotes').select('*');
  if(finalError) return Response.json({error:finalError.message},{status:500});
  const {data:crypto, error:cryptoError}=await supabaseAdmin.from('crypto_assets').select('symbol,price_usd,updated_at').eq('price_quote_basis','USD').in('symbol',['BTC','TRX','XRP','USDT']);
  if(cryptoError) return Response.json({error:cryptoError.message},{status:500});
  const quotes:Record<string,{units_per_usd:number;quoted_at:string}> = Object.fromEntries((final??[]).map(q=>[q.symbol,{units_per_usd:Number(q.units_per_usd),quoted_at:q.quoted_at}]));
  // The market refresh has already converted USDT tickers to USD; do not convert twice.
  for(const c of crypto??[]) if(Number(c.price_usd)>0&&c.updated_at) quotes[c.symbol]={units_per_usd:1/Number(c.price_usd),quoted_at:c.updated_at};
  return Response.json(quotes,{headers:{'Cache-Control':'public, max-age=60'}});
} } } });