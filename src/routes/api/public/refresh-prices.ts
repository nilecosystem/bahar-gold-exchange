import { createFileRoute } from "@tanstack/react-router";
import { requireCronOrAdmin } from "@/lib/admin-request.server";

/** Slightly under the 5-minute schedule so a scheduled run is never skipped by a few seconds. */
const MIN_INTERVAL_MS = 4.5 * 60 * 1000;

type BoardItem = { key: string; group: "gold" | "coin" | "fx" | "crypto"; price: number; unit: "toman" | "usd"; change: number | null };

const TGJU: Array<[string, BoardItem["group"]]> = [
  ["geram18", "gold"], ["sekee", "coin"], ["nim", "coin"], ["rob", "coin"],
  ["price_dollar_rl", "fx"], ["price_eur", "fx"], ["price_gbp", "fx"], ["price_aed", "fx"], ["price_try", "fx"],
];

/** Snapshot for the home page market board. Failures of single items are skipped. */
async function buildBoard(goldUsd: number, usdToman: number): Promise<BoardItem[]> {
  const num = (v: unknown) => Number(String(v ?? "").replace(/<[^>]+>|,|%/g, ""));
  const tg = await Promise.all(TGJU.map(async ([key, group]) => {
    try {
      const r = await fetch(`https://api.tgju.org/v1/market/indicator/summary-table-data/${key}`, { signal: AbortSignal.timeout(8000) });
      const row = (await r.json())?.data?.[0];
      const close = num(row?.[3]); const prevOpen = num(row?.[0]);
      if (!(close > 0)) return null;
      return { key, group, price: Math.round(close / 10), unit: "toman", change: prevOpen > 0 ? ((close - prevOpen) / prevOpen) * 100 : null } as BoardItem;
    } catch { return null; }
  }));
  let crypto: BoardItem[] = [];
  try {
    const r = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,tether,tron,binancecoin&vs_currencies=usd&include_24hr_change=true", { signal: AbortSignal.timeout(8000) });
    const j = (await r.json()) as Record<string, { usd: number; usd_24h_change: number }>;
    const ids = ["bitcoin", "ethereum", "tether", "tron", "binancecoin"];
    crypto = Object.entries(j).filter(([key, v]) => ids.includes(key) && typeof v?.usd === "number").map(([key, v]) => ({ key, group: "crypto", price: v.usd, unit: "usd", change: v.usd_24h_change ?? null }));
  } catch { /* skip */ }
  return [
    { key: "xau", group: "gold", price: goldUsd, unit: "usd", change: null },
    { key: "gold24", group: "gold", price: Math.round((goldUsd / 31.1035) * usdToman), unit: "toman", change: null },
    ...tg.filter((x): x is BoardItem => x !== null),
    ...crypto,
  ];
}

/**
 * Scheduled job or signed-in admin only. Fetches world gold (gold-api.com) and the free-market
 * dollar rate (TGJU, rial → toman) at most once every 5 minutes, only in live mode.
 */
export const Route = createFileRoute("/api/public/refresh-prices")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await requireCronOrAdmin(request);
        if (denied) return denied;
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
          const board = await buildBoard(gold, usd);
          await supabaseAdmin.from("market").update({
            board,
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
