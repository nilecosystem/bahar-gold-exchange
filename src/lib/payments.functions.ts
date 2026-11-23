import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const UUID = /^[0-9a-f-]{36}$/i;

/**
 * Unified checkout entry point for every ecosystem section.
 * create_payment() (as the signed-in user) validates order, method, limits, KYC and live mode;
 * this function only adds the provider step (e.g. creating the PayPal order) on the server.
 */
export const beginPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: { orderId: string; methodId: string; key: string; origin: string }) => {
    if (!UUID.test(String(i?.orderId))) throw new Error("order_not_found");
    if (!/^[a-z0-9_-]{2,60}$/i.test(String(i?.methodId))) throw new Error("payment_unavailable");
    if (!/^[A-Za-z0-9_-]{8,80}$/.test(String(i?.key))) throw new Error("invalid_request");
    return { orderId: i.orderId, methodId: i.methodId, key: i.key, origin: String(i.origin ?? "") };
  })
  .handler(async ({ data, context }) => {
    const { data: paymentId, error } = await context.supabase.rpc("create_payment", { _order: data.orderId, _method: data.methodId, _key: data.key });
    if (error || !paymentId) throw new Error(error?.message ?? "payment_unavailable");
    const { data: p } = await context.supabase.from("payments").select("id,reference,adapter,status,provider_ref,total_usd").eq("id", paymentId).single();
    if (!p) throw new Error("unknown_payment");
    if (p.adapter !== "paypal") return { kind: "instructions" as const, paymentId: p.id };

    const { getRequest } = await import("@tanstack/react-start/server");
    let requestOrigin: string | null = null;
    try { requestOrigin = new URL(getRequest().url).origin; } catch { requestOrigin = null; }
    const { resolveCallbackOrigin } = await import("@/lib/payment-origin");
    const origin = resolveCallbackOrigin(data.origin, requestOrigin);
    if (!origin) throw new Error("bad_origin");

    const { loadPaypalContext } = await import("@/lib/payments/sync.server");
    const ctx = await loadPaypalContext(p.id);
    if (!ctx?.creds) throw new Error("provider_not_configured");
    const { paypalCreateOrder, paypalGetOrder } = await import("@/lib/payments/paypal.server");
    if (p.provider_ref) {
      const existing = await paypalGetOrder(ctx.creds, p.provider_ref);
      const link = existing.links?.find((l) => l.rel === "payer-action" || l.rel === "approve")?.href;
      if (link) return { kind: "redirect" as const, url: link, paymentId: p.id };
    }
    const back = `${origin}/api/public/pay/paypal-return?payment=${p.id}`;
    const created = await paypalCreateOrder(ctx.creds, { id: p.id, reference: p.reference, total_usd: Number(p.total_usd) }, { returnUrl: back, cancelUrl: `${back}&cancel=1` });
    const { error: upErr } = await ctx.db.rpc("payment_provider_update", { _payment: p.id, _status: "pending", _provider_ref: created.orderId, _event: "paypal_order_created", _detail: { paypal_order: created.orderId } });
    if (upErr) throw new Error(upErr.message);
    return { kind: "redirect" as const, url: created.approveUrl, paymentId: p.id };
  });

async function assertAdmin(context: { supabase: { rpc: (fn: "has_role", args: { _user_id: string; _role: "admin" }) => PromiseLike<{ data: boolean | null }> }; userId: string }) {
  const { data } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!data) throw new Error("not_allowed");
}

/** Admin: re-read a PayPal payment from PayPal and record the verified result. */
export const adminSyncPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: { paymentId: string }) => {
    if (!UUID.test(String(i?.paymentId))) throw new Error("unknown_payment");
    return { paymentId: i.paymentId };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { syncPaypalPayment } = await import("@/lib/payments/sync.server");
    return { result: await syncPaypalPayment(data.paymentId, "provider_api", { capture: false }) };
  });

/** Admin: which provider credentials exist on the server (booleans only, never values) and do they work. */
export const adminProviderHealth = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: { test?: boolean }) => ({ test: i?.test === true }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: pr } = await supabaseAdmin.from("payment_providers").select("config,mode").eq("id", "paypal").maybeSingle();
    const { paypalCredentials, paypalVerifyCredentials } = await import("@/lib/payments/paypal.server");
    const cfg = (pr?.config ?? {}) as Record<string, string | null>;
    const sandbox = paypalCredentials("sandbox", cfg);
    const live = paypalCredentials("live", cfg);
    let sandboxTest: { ok: boolean; outcome: string; error: string | null } | null = null;
    if (data.test && sandbox) sandboxTest = await paypalVerifyCredentials(sandbox);
    return {
      paypal: {
        sandboxKey: !!sandbox, liveKey: !!live,
        webhookSandbox: !!cfg["webhook_id_sandbox"], webhookLive: !!cfg["webhook_id_live"],
        sandboxTest,
      },
    };
  });
