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

type Mode = "sandbox" | "live";
const MODE = (v: unknown): Mode => (v === "live" ? "live" : "sandbox");

async function paypalAdminContext(mode: Mode) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: pr } = await supabaseAdmin.from("payment_providers").select("config").eq("id", "paypal").maybeSingle();
  const config = (pr?.config ?? {}) as Record<string, unknown>;
  const { paypalCredentials } = await import("@/lib/payments/paypal.server");
  const creds = paypalCredentials(mode, config as Record<string, string | null>);
  if (!creds) throw new Error("provider_not_configured");
  return { config, creds };
}

/** Save webhook IDs through the admin's own session so RLS and the provider guard still apply. */
async function saveWebhookIds(supabase: { from: (t: "payment_providers") => { update: (v: { config: never }) => { eq: (c: "id", v: string) => PromiseLike<{ error: { message: string } | null }> } } }, config: Record<string, unknown>, mode: Mode, ids: string[], primary: string | null) {
  const next = { ...config, [`webhook_ids_${mode}`]: ids, [`webhook_id_${mode}`]: primary };
  const { error } = await supabase.from("payment_providers").update({ config: next as never }).eq("id", "paypal");
  if (error) throw new Error(error.message);
}

/** Admin: PayPal webhooks registered for a mode, and which ones this site has saved. */
export const adminPaypalWebhooks = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: { mode?: string }) => ({ mode: MODE(i?.mode) }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { PAYPAL_WEBHOOK_ORIGINS, PAYPAL_WEBHOOK_PATH, PAYPAL_WEBHOOK_EVENTS } = await import("@/lib/payment-origin");
    let ctx: Awaited<ReturnType<typeof paypalAdminContext>>;
    try { ctx = await paypalAdminContext(data.mode); } catch { return { connected: false, targets: [], hooks: [] }; }
    const { paypalListWebhooks, savedWebhookIds } = await import("@/lib/payments/paypal.server");
    const saved = savedWebhookIds(data.mode, ctx.config);
    const hooks = (await paypalListWebhooks(ctx.creds)).map((h) => ({
      ...h, saved: saved.includes(h.id), ours: h.url.endsWith(PAYPAL_WEBHOOK_PATH),
      missingEvents: PAYPAL_WEBHOOK_EVENTS.filter((e) => !h.events.includes(e) && !h.events.includes("*")),
    }));
    return { connected: true, targets: PAYPAL_WEBHOOK_ORIGINS.map((o) => `${o}${PAYPAL_WEBHOOK_PATH}`), hooks };
  });

/** Admin: register (or repair) the webhook for one approved site address and save its ID. */
export const adminPaypalWebhookActivate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: { mode?: string; origin: string }) => ({ mode: MODE(i?.mode), origin: String(i?.origin ?? "") }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { PAYPAL_WEBHOOK_ORIGINS, PAYPAL_WEBHOOK_PATH, PAYPAL_WEBHOOK_EVENTS } = await import("@/lib/payment-origin");
    if (!(PAYPAL_WEBHOOK_ORIGINS as readonly string[]).includes(data.origin)) throw new Error("bad_origin");
    const url = `${data.origin}${PAYPAL_WEBHOOK_PATH}`;
    const ctx = await paypalAdminContext(data.mode);
    const { paypalCreateWebhook, paypalListWebhooks, paypalUpdateWebhookEvents, savedWebhookIds } = await import("@/lib/payments/paypal.server");
    const existing = (await paypalListWebhooks(ctx.creds)).find((h) => h.url === url);
    let id: string;
    if (existing) {
      id = existing.id;
      if (PAYPAL_WEBHOOK_EVENTS.some((e) => !existing.events.includes(e))) await paypalUpdateWebhookEvents(ctx.creds, id, PAYPAL_WEBHOOK_EVENTS);
    } else {
      id = await paypalCreateWebhook(ctx.creds, url, PAYPAL_WEBHOOK_EVENTS);
    }
    const ids = [...new Set([id, ...savedWebhookIds(data.mode, ctx.config)])].slice(0, 5);
    // The production domain is the primary ID when present; otherwise the newest one.
    const primary = data.origin === PAYPAL_WEBHOOK_ORIGINS[0] ? id : ((ctx.config[`webhook_id_${data.mode}`] as string | null) ?? id);
    await saveWebhookIds(context.supabase as never, ctx.config, data.mode, ids, primary);
    return { id, url };
  });

/** Admin: remove a webhook from PayPal and from the saved IDs. */
export const adminPaypalWebhookRemove = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: { mode?: string; id: string }) => {
    if (!/^[A-Z0-9]{8,40}$/.test(String(i?.id))) throw new Error("invalid_request");
    return { mode: MODE(i?.mode), id: i.id };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const ctx = await paypalAdminContext(data.mode);
    const { paypalDeleteWebhook, paypalListWebhooks, savedWebhookIds } = await import("@/lib/payments/paypal.server");
    const { PAYPAL_WEBHOOK_ORIGINS, PAYPAL_WEBHOOK_PATH } = await import("@/lib/payment-origin");
    const ours = new Set(PAYPAL_WEBHOOK_ORIGINS.map((o) => `${o}${PAYPAL_WEBHOOK_PATH}`));
    // Only this site's own webhooks may be removed; other services' alerts on the account stay untouched.
    if ((await paypalListWebhooks(ctx.creds)).some((h) => h.id === data.id && ours.has(h.url))) await paypalDeleteWebhook(ctx.creds, data.id);
    const ids = savedWebhookIds(data.mode, ctx.config).filter((x) => x !== data.id);
    const current = ctx.config[`webhook_id_${data.mode}`];
    await saveWebhookIds(context.supabase as never, ctx.config, data.mode, ids, current === data.id ? (ids[0] ?? null) : ((current as string | null) ?? null));
    return { ok: true };
  });
