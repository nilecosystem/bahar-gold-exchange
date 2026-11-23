import { createFileRoute } from "@tanstack/react-router";

const MIN_INTERVAL_MS = 60 * 1000;

/** Public, input-free, throttled: pulls OKX spot USDT tickers and updates crypto_assets prices.
 *  On the very first run (empty table) it seeds every OKX USDT pair; afterwards only admin-listed coins are priced. */
export const Route = createFileRoute("/api/public/refresh-crypto")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async () => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: last } = await supabaseAdmin.from("crypto_assets").select("updated_at").order("updated_at", { ascending: false, nullsFirst: false }).limit(1).maybeSingle();
        const { count } = await supabaseAdmin.from("crypto_assets").select("symbol", { count: "exact", head: true });
        if (count && last?.updated_at && Date.now() - new Date(last.updated_at).getTime() < MIN_INTERVAL_MS) return Response.json({ skipped: true });
        const r = await fetch("https://www.okx.com/api/v5/market/tickers?instType=SPOT", { signal: AbortSignal.timeout(10000) });
        if (!r.ok) return Response.json({ error: r.status }, { status: 502 });
        const j = (await r.json()) as { data: { instId: string; last: string; open24h: string; volCcy24h: string }[] };
        const now = new Date().toISOString();
        const ticks = j.data.filter((x) => x.instId.endsWith("-USDT")).sort((a, b) => Number(b.volCcy24h) - Number(a.volCcy24h));
        const map = new Map(ticks.map((x) => [x.instId.slice(0, -5), x]));
        let symbols: string[];
        if (!count) symbols = [...map.keys()];
        else symbols = ((await supabaseAdmin.from("crypto_assets").select("symbol")).data ?? []).map((x) => x.symbol);
        const rows = symbols.filter((s) => map.has(s)).map((s, i) => {
          const x = map.get(s)!;
          return { symbol: s, price_usd: Number(x.last), open24h: Number(x.open24h), vol_usd: Number(x.volCcy24h), updated_at: now, ...(count ? {} : { name: s, sort: i }) };
        });
        for (let i = 0; i < rows.length; i += 200) await supabaseAdmin.from("crypto_assets").upsert(rows.slice(i, i + 200), { onConflict: "symbol" });
        return Response.json({ updated: rows.length });
      },
    },
  },
});
