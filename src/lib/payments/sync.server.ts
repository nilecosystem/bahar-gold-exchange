/**
 * Server-side payment synchronisation shared by the PayPal return URL, the webhook and the admin "sync" button.
 * Every state change goes through definer RPCs that enforce the status machine and settle the order once.
 */
import { paypalCaptureOrder, paypalCredentials, paypalGetOrder, readCapture, type PaypalConfig } from "./paypal.server";

type Source = "provider_api" | "provider_webhook";
export type SyncResult = "completed" | "processing" | "failed" | "pending" | "cancelled" | "not_found" | "not_configured" | "mismatch";

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export async function loadPaypalContext(paymentId: string) {
  const db = await admin();
  const { data: p } = await db.from("payments").select("id,reference,status,provider_id,provider_ref,total_usd,mode,adapter").eq("id", paymentId).maybeSingle();
  if (!p || p.adapter !== "paypal") return null;
  const { data: pr } = await db.from("payment_providers").select("config").eq("id", p.provider_id).maybeSingle();
  const creds = paypalCredentials(p.mode as "sandbox" | "live", (pr?.config ?? {}) as PaypalConfig);
  return { db, p, creds };
}

/** Capture (if approved) or read the PayPal order and record a verified result. */
export async function syncPaypalPayment(paymentId: string, source: Source, opts: { capture: boolean; settle?: boolean }): Promise<SyncResult> {
  const ctx = await loadPaypalContext(paymentId);
  if (!ctx) return "not_found";
  const { db, p, creds } = ctx;
  if (p.status === "completed") return "completed";
  if (!p.provider_ref) return "pending";
  if (!creds) return "not_configured";
  if (!["created", "pending", "processing"].includes(p.status)) return p.status === "cancelled" ? "cancelled" : "failed";

  const order = opts.capture ? await paypalCaptureOrder(creds, p.provider_ref, p.id) : await paypalGetOrder(creds, p.provider_ref);
  const c = readCapture(order, { paymentId: p.id, totalUsd: Number(p.total_usd) });
  const detail = { paypal_status: c.orderStatus, capture_status: c.captureStatus, capture_id: c.captureId };

  if (!c.belongsToPayment) {
    await db.rpc("payment_provider_update", { _payment: p.id, _status: null as never, _provider_ref: null as never, _event: "custom_id_mismatch", _detail: detail });
    return "mismatch";
  }
  if (c.captureStatus === "COMPLETED") {
    if (opts.settle === false) {
      await db.rpc("payment_provider_update", { _payment: p.id, _status: "processing", _provider_ref: null as never, _event: "capture_completed_awaiting_webhook", _detail: detail });
      return "processing";
    }
    if (!c.amountMatches) {
      await db.rpc("payment_provider_complete", { _payment: p.id, _provider_ref: p.provider_ref, _capture_ref: c.captureId ?? "", _amount: Number(c.value), _currency: c.currency ?? "", _source: source, _detail: detail });
      return "mismatch";
    }
    const { data: ok, error } = await db.rpc("payment_provider_complete", {
      _payment: p.id, _provider_ref: p.provider_ref, _capture_ref: c.captureId ?? "", _amount: Number(c.value), _currency: c.currency ?? "USD", _source: source, _detail: detail,
    });
    if (error) throw new Error(error.message);
    return ok === false ? "completed" : "completed";
  }
  if (c.captureStatus === "PENDING") {
    await db.rpc("payment_provider_update", { _payment: p.id, _status: "processing", _provider_ref: null as never, _event: "capture_pending", _detail: detail });
    return "processing";
  }
  if (c.captureStatus === "DECLINED" || c.captureStatus === "FAILED" || c.orderStatus === "VOIDED") {
    await db.rpc("payment_provider_update", { _payment: p.id, _status: "failed", _provider_ref: null as never, _event: "capture_declined", _detail: detail, _failure: c.captureStatus ?? c.orderStatus });
    return "failed";
  }
  await db.rpc("payment_provider_update", { _payment: p.id, _status: null as never, _provider_ref: null as never, _event: "status_checked", _detail: detail });
  return "pending";
}
