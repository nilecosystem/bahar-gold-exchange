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
  const {data:crypto, error:cryptoError}=await supabaseAdmin.from('crypto_assets').select('symbol,price_usd,updated_at').in('symbol',['BTC','TRX','XRP','USDT']);
  if(cryptoError) return Response.json({error:cryptoError.message},{status:500});
  const quotes:Record<string,{units_per_usd:number;quoted_at:string}> = Object.fromEntries((final??[]).map(q=>[q.symbol,{units_per_usd:Number(q.units_per_usd),quoted_at:q.quoted_at}]));
  // OKX spot prices are USDT, not USD: no peg assumption. USDT/USD must be separately sourced.
  try {
    const res=await fetch('https://api.coinbase.com/v2/prices/USDT-USD/spot',{signal:AbortSignal.timeout(4000)});
    if(!res.ok) throw new Error(`USDT reference [${res.status}]: ${await res.text()}`);
    const body=await res.json() as {data:{amount:string}}; const rate=Number(body.data.amount);
    if(!(rate>0)) throw new Error('Invalid USDT/USD quote');
    const now=new Date().toISOString(); quotes['USDT']={units_per_usd:1/rate,quoted_at:now};
    for(const c of crypto??[]) if(c.symbol!=='USDT'&&Number(c.price_usd)>0&&c.updated_at) quotes[c.symbol]={units_per_usd:1/(Number(c.price_usd)*rate),quoted_at:c.updated_at};
  }catch(e){console.error('USDT/USD reference failed',e);}
  return Response.json(quotes,{headers:{'Cache-Control':'public, max-age=60'}});
} } } });