import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

/** Slightly under the 6-hour schedule so the scheduled run is never skipped by a few seconds. */
const MIN_INTERVAL_MS = 5.5 * 60 * 60 * 1000;

/** True when the bearer token belongs to a signed-in administrator (checked as that user, not with admin rights). */
async function isAdminRequest(request: Request) {
  const token = /^Bearer ([^\s,]+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  const url = process.env["SUPABASE_URL"];
  if (!token || !key || !url) return false;
  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: { Authorization: `Bearer ${token}` },
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
  const { data: auth } = await db.auth.getUser(token);
  if (!auth.user) return false;
  const { data } = await db.rpc("has_role", { _user_id: auth.user.id, _role: "admin" });
  return data === true;
}

/** Scheduled job or signed-in admin only; throttled. Updates APY of OKX Simple Earn staking plans from OKX's public lending-rate summary. */
export const Route = createFileRoute("/api/public/refresh-invest")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const cronFailure = await authenticateCronRequest(request);
        if (cronFailure && !(await isAdminRequest(request))) return new Response("Unauthorized", { status: 401 });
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
