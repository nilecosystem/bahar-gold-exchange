/**
 * PayPal adapter (server only). All calls go through the Lovable connector gateway with the
 * project-linked connection key, so no PayPal secret ever reaches the browser or the database.
 */
import { isPaypalSecretName, sameUsd } from "./rules";

const GATEWAY = "https://connector-gateway.lovable.dev/paypal";

export type PaypalConfig = {
  sandbox_secret_env?: string | null;
  live_secret_env?: string | null;
  webhook_id_sandbox?: string | null;
  webhook_id_live?: string | null;
};

export class PaypalError extends Error {
  constructor(public status: number, public body: string, public issue?: string) {
    super(`paypal_${status}`);
  }
}

/** Resolve the connection key for the provider's current mode; null when it is not configured. */
export function paypalCredentials(mode: "sandbox" | "live", config: PaypalConfig) {
  const lovable = process.env["LOVABLE_API_KEY"];
  const name = mode === "live" ? config.live_secret_env : config.sandbox_secret_env;
  if (!lovable || !isPaypalSecretName(name)) return null;
  const key = process.env[name];
  return key ? { lovable, key } : null;
}

async function call(creds: { lovable: string; key: string }, path: string, init: { method?: string; body?: unknown; requestId?: string } = {}) {
  const res = await fetch(`${GATEWAY}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${creds.lovable}`,
      "X-Connection-Api-Key": creds.key,
      "Content-Type": "application/json",
      Accept: "application/json",
      Prefer: "return=representation",
      ...(init.requestId ? { "PayPal-Request-Id": init.requestId } : {}),
    },
    ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
  });
  const text = await res.text();
  if (!res.ok) {
    let issue: string | undefined;
    try { issue = (JSON.parse(text) as { details?: { issue?: string }[] }).details?.[0]?.issue; } catch { issue = undefined; }
    console.error(`PayPal ${path} failed [${res.status}]: ${text.slice(0, 500)}`);
    throw new PaypalError(res.status, text.slice(0, 2000), issue);
  }
  return text ? (JSON.parse(text) as Record<string, unknown>) : {};
}

type PaypalOrder = {
  id?: string;
  status?: string;
  links?: { rel?: string; href?: string }[];
  purchase_units?: {
    custom_id?: string;
    amount?: { currency_code?: string; value?: string };
    payments?: { captures?: { id?: string; status?: string; amount?: { currency_code?: string; value?: string } }[] };
  }[];
};

export async function paypalCreateOrder(
  creds: { lovable: string; key: string },
  p: { id: string; reference: string; total_usd: number },
  urls: { returnUrl: string; cancelUrl: string },
) {
  const order = (await call(creds, "/v2/checkout/orders", {
    method: "POST",
    requestId: `create-${p.id}`,
    body: {
      intent: "CAPTURE",
      purchase_units: [{
        reference_id: p.reference,
        custom_id: p.id,
        invoice_id: p.reference,
        description: `NILE Ecosystem order ${p.reference}`,
        amount: { currency_code: "USD", value: p.total_usd.toFixed(2) },
      }],
      payment_source: { paypal: { experience_context: {
        brand_name: "NILE Ecosystem", user_action: "PAY_NOW", shipping_preference: "NO_SHIPPING",
        return_url: urls.returnUrl, cancel_url: urls.cancelUrl,
      } } },
    },
  })) as PaypalOrder;
  const approve = order.links?.find((l) => l.rel === "payer-action" || l.rel === "approve")?.href;
  if (!order.id || !approve) throw new PaypalError(502, "missing order id or approval link");
  return { orderId: order.id, approveUrl: approve };
}

export async function paypalGetOrder(creds: { lovable: string; key: string }, orderId: string) {
  return (await call(creds, `/v2/checkout/orders/${encodeURIComponent(orderId)}`)) as PaypalOrder;
}

export async function paypalCaptureOrder(creds: { lovable: string; key: string }, orderId: string, paymentId: string) {
  try {
    return (await call(creds, `/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, { method: "POST", requestId: `capture-${paymentId}`, body: {} })) as PaypalOrder;
  } catch (e) {
    // Already captured (e.g. by the webhook): read the order instead of capturing twice.
    if (e instanceof PaypalError && e.issue === "ORDER_ALREADY_CAPTURED") return paypalGetOrder(creds, orderId);
    throw e;
  }
}

/** Reduce a PayPal order to what we trust: the first capture, checked against our stored amount. */
export function readCapture(order: PaypalOrder, expected: { paymentId: string; totalUsd: number }) {
  const unit = order.purchase_units?.[0];
  const cap = unit?.payments?.captures?.[0];
  return {
    orderStatus: order.status ?? "",
    captureId: cap?.id ?? null,
    captureStatus: cap?.status ?? null,
    currency: cap?.amount?.currency_code ?? unit?.amount?.currency_code ?? null,
    value: cap?.amount?.value ?? unit?.amount?.value ?? null,
    belongsToPayment: !unit?.custom_id || unit.custom_id === expected.paymentId,
    amountMatches: sameUsd(cap?.amount?.value ?? unit?.amount?.value, expected.totalUsd) && (cap?.amount?.currency_code ?? unit?.amount?.currency_code) === "USD",
  };
}

/** Verify a webhook with PayPal; only exact SUCCESS counts. */
export async function paypalVerifyWebhook(creds: { lovable: string; key: string }, webhookId: string, headers: Headers, event: unknown) {
  const h = (n: string) => headers.get(n) ?? "";
  if (!h("paypal-transmission-id") || !h("paypal-transmission-sig")) return false;
  try {
    const r = (await call(creds, "/v1/notifications/verify-webhook-signature", {
      method: "POST",
      body: {
        auth_algo: h("paypal-auth-algo"), cert_url: h("paypal-cert-url"), transmission_id: h("paypal-transmission-id"),
        transmission_sig: h("paypal-transmission-sig"), transmission_time: h("paypal-transmission-time"),
        webhook_id: webhookId, webhook_event: event,
      },
    })) as { verification_status?: string };
    return r.verification_status === "SUCCESS";
  } catch {
    return false;
  }
}

/** Non-destructive credential check through the gateway. */
export async function paypalVerifyCredentials(creds: { lovable: string; key: string }) {
  const res = await fetch("https://connector-gateway.lovable.dev/api/v1/verify_credentials", {
    method: "POST", headers: { Authorization: `Bearer ${creds.lovable}`, "X-Connection-Api-Key": creds.key },
  });
  const body = (await res.json().catch(() => ({}))) as { outcome?: string; error?: string };
  return { ok: res.ok && body.outcome === "verified", outcome: body.outcome ?? `http_${res.status}`, error: body.error ?? null };
}

type PaypalWebhook = { id: string; url: string; event_types?: { name: string }[] };

export async function paypalListWebhooks(creds: { lovable: string; key: string }) {
  const r = (await call(creds, "/v1/notifications/webhooks")) as { webhooks?: PaypalWebhook[] };
  return (r.webhooks ?? []).map((w) => ({ id: w.id, url: w.url, events: (w.event_types ?? []).map((e) => e.name) }));
}

export async function paypalCreateWebhook(creds: { lovable: string; key: string }, url: string, events: readonly string[]) {
  const r = (await call(creds, "/v1/notifications/webhooks", { method: "POST", body: { url, event_types: events.map((name) => ({ name })) } })) as { id?: string };
  if (!r.id) throw new PaypalError(502, "missing webhook id");
  return r.id;
}

export async function paypalUpdateWebhookEvents(creds: { lovable: string; key: string }, id: string, events: readonly string[]) {
  await call(creds, `/v1/notifications/webhooks/${encodeURIComponent(id)}`, {
    method: "PATCH", body: [{ op: "replace", path: "/event_types", value: events.map((name) => ({ name })) }],
  });
}

export async function paypalDeleteWebhook(creds: { lovable: string; key: string }, id: string) {
  await call(creds, `/v1/notifications/webhooks/${encodeURIComponent(id)}`, { method: "DELETE" });
}

/** Webhook IDs saved for a mode: the primary one plus any other registered site addresses. */
export function savedWebhookIds(mode: "sandbox" | "live", config: Record<string, unknown>) {
  const primary = config[mode === "live" ? "webhook_id_live" : "webhook_id_sandbox"];
  const list = config[mode === "live" ? "webhook_ids_live" : "webhook_ids_sandbox"];
  const ids = [primary, ...(Array.isArray(list) ? list : [])].filter((v): v is string => typeof v === "string" && /^[A-Z0-9]{8,40}$/.test(v));
  return [...new Set(ids)].slice(0, 5);
}
