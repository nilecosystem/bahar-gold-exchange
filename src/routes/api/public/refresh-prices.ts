import { createFileRoute } from "@tanstack/react-router";

const MIN_INTERVAL_MS = 5 * 60 * 1000;

/**
 * Public, input-free trigger. Fetches world gold (gold-api.com) and the free-market
 * dollar rate (TGJU, rial → toman) at most once every 5 minutes, only in live mode.
 */
export const Route = createFileRoute("/api/public/refresh-prices")({
  server: {
    handlers: {
      POST: async () => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: m } = await supabaseAdmin.from("market").select("price_mode, live_fetched_at").eq("id", 1).single();
        if (!m || m.price_mode !== "live") return Response.json({ skipped: "manual" });
        if (m.live_fetched_at && Date.now() - new Date(m.live_fetched_at).getTime() < MIN_INTERVAL_MS)
          return Response.json({ skipped: "fresh" });
        // claim the slot first so parallel visitors don't all fetch
        await supabaseAdmin.from("market").update({ live_fetched_at: new Date().toISOString() }).eq("id", 1);
        try {
          const [goldRes, usdRes] = await Promise.all([
            fetch("https://api.gold-api.com/price/XAU", { signal: AbortSignal.timeout(8000) }),
            fetch("https://api.tgju.org/v1/market/indicator/summary-table-data/price_dollar_rl", { signal: AbortSignal.timeout(8000) }),
          ]);
          const gold = Number((await goldRes.json())?.price);
          const usdJson = await usdRes.json();
          const usdRial = Number(String(usdJson?.data?.[0]?.[3] ?? "").replace(/,/g, ""));
          const usd = usdRial / 10;
          if (!(gold > 500 && gold < 50000) || !(usd > 10000 && usd < 100000000)) throw new Error("out_of_range");
          await supabaseAdmin.from("market").update({
            gold_usd_oz: Math.round(gold * 100) / 100,
            usd_rate: Math.round(usd),
            live_error: null,
            live_source: "gold-api.com (XAU) + tgju.org (USD)",
          }).eq("id", 1);
          return Response.json({ ok: true });
        } catch (e) {
          await supabaseAdmin.from("market").update({ live_error: e instanceof Error ? e.message : "fetch_failed" }).eq("id", 1);
          return Response.json({ ok: false }, { status: 502 });
        }
      },
    },
  },
});
