import { createFileRoute } from '@tanstack/react-router';
export const Route = createFileRoute('/api/public/display-quotes')({ staticData: { sitemap: false }, server: { handlers: { GET: async () => {
  // Read-only: quotes are refreshed by the scheduled price job, never by visitors.
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: final, error:finalError } = await supabaseAdmin.from('currency_quotes').select('*');
  if(finalError) return Response.json({error:'quotes_unavailable'},{status:503});
  const {data:crypto, error:cryptoError}=await supabaseAdmin.from('crypto_assets').select('symbol,price_usd,updated_at').eq('enabled',true).eq('price_quote_basis','USD').in('symbol',['BTC','TRX','XRP','USDT']);
  if(cryptoError) return Response.json({error:'quotes_unavailable'},{status:503});
  const quotes:Record<string,{units_per_usd:number;quoted_at:string}> = Object.fromEntries((final??[]).map(q=>[q.symbol,{units_per_usd:Number(q.units_per_usd),quoted_at:q.quoted_at}]));
  // The market refresh has already converted USDT tickers to USD; do not convert twice.
  for(const c of crypto??[]) if(Number(c.price_usd)>0&&c.updated_at) quotes[c.symbol]={units_per_usd:1/Number(c.price_usd),quoted_at:c.updated_at};
  return Response.json(quotes,{headers:{'Cache-Control':'public, max-age=60'}});
} } } });