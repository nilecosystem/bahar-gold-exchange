import { createFileRoute } from "@tanstack/react-router";

const MIN_INTERVAL_MS = 6 * 60 * 60 * 1000;

/** Public, input-free, throttled (≤1 fetch / 6h): updates APY of OKX Simple Earn staking plans from OKX's public lending-rate summary. */
export const Route = createFileRoute("/api/public/refresh-invest")({
  server: {
    handlers: {
      POST: async () => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: plans } = await supabaseAdmin.from("invest_plans").select("id, asset, apy_updated_at").eq("kind", "staking").ilike("platform", "OKX%");
        if (!plans?.length) return Response.json({ updated: 0 });
        const last = Math.max(...plans.map((p) => (p.apy_updated_at ? new Date(p.apy_updated_at).getTime() : 0)));
        if (Date.now() - last < MIN_INTERVAL_MS) return Response.json({ skipped: true });
        const r = await fetch("https://www.okx.com/api/v5/finance/savings/lending-rate-summary", { signal: AbortSignal.timeout(10000) });
        if (!r.ok) return Response.json({ error: r.status }, { status: 502 });
        const j = (await r.json()) as { data: { ccy: string; estRate: string; avgRate: string }[] };
        const map = new Map(j.data.map((x) => [x.ccy, Number(x.estRate || x.avgRate)]));
        const now = new Date().toISOString();
        let n = 0;
        for (const p of plans) {
          const rate = map.get(p.asset);
          const patch = rate != null && Number.isFinite(rate) ? { apy_pct: Math.round(rate * 10000) / 100, apy_updated_at: now } : { apy_updated_at: now };
          await supabaseAdmin.from("invest_plans").update(patch).eq("id", p.id);
          if ("apy_pct" in patch) n++;
        }
        return Response.json({ updated: n });
      },
    },
  },
});
