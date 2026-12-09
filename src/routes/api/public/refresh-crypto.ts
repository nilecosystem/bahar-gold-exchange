import { createFileRoute } from "@tanstack/react-router";
import { usdSpotPrice } from '@/lib/crypto-prices';
import { requireCronOrAdmin } from '@/lib/admin-request.server';
import { refreshFiatQuotes } from '@/lib/fiat-quotes.server';

const MIN_INTERVAL_MS = 60 * 1000;

/** Scheduled job or signed-in admin only; throttled: pulls OKX spot USDT tickers and updates crypto_assets prices.
 *  On the very first run (empty table) it seeds every OKX USDT pair; afterwards only admin-listed coins are priced. */
export const Route = createFileRoute("/api/public/refresh-crypto")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await requireCronOrAdmin(request);
        if (denied) return denied;
        await refreshFiatQuotes();
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: last } = await supabaseAdmin.from("crypto_assets").select("updated_at").eq('price_quote_basis','USD').order("updated_at", { ascending: false, nullsFirst: false }).limit(1).maybeSingle();
        const { count } = await supabaseAdmin.from("crypto_assets").select("symbol", { count: "exact", head: true });
        if (count && last?.updated_at && Date.now() - new Date(last.updated_at).getTime() < MIN_INTERVAL_MS) return Response.json({ skipped: true });
        const r = await fetch("https://www.okx.com/api/v5/market/tickers?instType=SPOT", { signal: AbortSignal.timeout(10000) });
        if (!r.ok) return Response.json({ error: r.status }, { status: 502 });
        const j = (await r.json()) as { data: { instId: string; last: string; open24h: string; volCcy24h: string }[] };
        let usdtUsd: number;
        try {
          const reference = await fetch('https://api.coinbase.com/v2/prices/USDT-USD/spot', {signal:AbortSignal.timeout(5000)});
          if (!reference.ok) throw new Error('reference_unavailable');
          const body = await reference.json() as {data:{amount:string}};
          usdtUsd = Number(body.data.amount);
          if (!Number.isFinite(usdtUsd) || usdtUsd <= 0) throw new Error('invalid_reference');
        } catch { return Response.json({error:'quote_unavailable'}, {status:503}); }
        const now = new Date().toISOString();
        const ticks = j.data.filter((x) => x.instId.endsWith("-USDT")).sort((a, b) => Number(b.volCcy24h) - Number(a.volCcy24h));
        const map = new Map(ticks.map((x) => [x.instId.slice(0, -5), x]));
        let symbols: string[];
        if (!count) symbols = [...map.keys()];
        else symbols = ((await supabaseAdmin.from("crypto_assets").select("symbol")).data ?? []).map((x) => x.symbol);
        const rows = symbols.flatMap((s, i) => {
          const x = map.get(s);
          if (!x) return [];
          const price = usdSpotPrice(Number(x.last), usdtUsd);
          if (price == null) return [];
          return [{symbol:s,price_usd:price,price_quote_basis:'USD',open24h:Number(x.open24h)*usdtUsd,vol_usd:Number(x.volCcy24h)*usdtUsd,updated_at:now,...(count?{}:{name:s,sort:i})}];
        });
        if(symbols.includes('USDT')) rows.push({symbol:'USDT',price_usd:usdtUsd,price_quote_basis:'USD',open24h:usdtUsd,vol_usd:0,updated_at:now});
        for (let i = 0; i < rows.length; i += 200) { const {error}=await supabaseAdmin.from("crypto_assets").upsert(rows.slice(i,i+200),{onConflict:'symbol'}); if(error) return Response.json({error:'price_update_failed'},{status:503}); }
        return Response.json({ updated: rows.length });
      },
    },
  },
});
