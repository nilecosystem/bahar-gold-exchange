import { createFileRoute } from "@tanstack/react-router";

const str = (v: unknown) => (typeof v === "string" ? v.slice(0, 120) : null);

/**
 * PayPal webhook. Every event is signature-verified with PayPal, de-duplicated by event id,
 * and then re-checked against PayPal's API before any payment status changes.
 */
export const Route = createFileRoute("/api/public/pay/paypal-webhook")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const raw = await request.text();
        if (raw.length > 100_000) return new Response(null, { status: 413 });
        let event: { id?: string; event_type?: string; resource?: Record<string, unknown> };
        try { event = JSON.parse(raw); } catch { return new Response(null, { status: 400 }); }
        if (typeof event.id !== "string" || typeof event.event_type !== "string") return new Response(null, { status: 400 });

        const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
        const { data: pr } = await db.from("payment_providers").select("config,mode,enabled").eq("id", "paypal").maybeSingle();
        const cfg = (pr?.config ?? {}) as Record<string, string | null>;
        const mode = (pr?.mode ?? "sandbox") as "sandbox" | "live";
        const webhookId = mode === "live" ? cfg["webhook_id_live"] : cfg["webhook_id_sandbox"];
        const { paypalCredentials, paypalVerifyWebhook } = await import("@/lib/payments/paypal.server");
        const creds = paypalCredentials(mode, cfg);
        if (!creds || !webhookId) return new Response(null, { status: 503 });
        if (!(await paypalVerifyWebhook(creds, webhookId, request.headers, event))) return new Response(null, { status: 400 });

        const res = event.resource ?? {};
        const related = (res["supplementary_data"] as { related_ids?: { order_id?: string } } | undefined)?.related_ids?.order_id;
        const orderId = event.event_type.startsWith("CHECKOUT.ORDER") ? String(res["id"] ?? "") : String(related ?? "");
        const { data: p } = orderId
          ? await db.from("payments").select("id,status").eq("provider_id", "paypal").eq("provider_ref", orderId).maybeSingle()
          : { data: null };

        const { data: isNew } = await db.rpc("payment_webhook_seen", {
          _provider: "paypal", _event_id: event.id, _event_type: event.event_type, _payment: (p?.id ?? null) as never,
          _detail: { resource_id: str(res["id"]), status: str(res["status"]) },
        });
        // Repeated events are ignored unless the payment is still open (sync is idempotent, so a retry after a failure is safe).
        if (!p || (!isNew && !["created", "pending", "processing"].includes(p.status))) return new Response("ok");

        const { syncPaypalPayment } = await import("@/lib/payments/sync.server");
        try {
          if (event.event_type === "CHECKOUT.ORDER.APPROVED") await syncPaypalPayment(p.id, "provider_webhook", { capture: true });
          else if (event.event_type.startsWith("PAYMENT.CAPTURE.")) {
            if (event.event_type === "PAYMENT.CAPTURE.REFUNDED" && p.status === "completed") {
              await db.rpc("payment_provider_update", { _payment: p.id, _status: "refunded", _provider_ref: null as never, _event: "paypal_refunded", _detail: { capture: str(res["id"]) } });
            } else {
              await syncPaypalPayment(p.id, "provider_webhook", { capture: false });
            }
          }
        } catch (e) {
          console.error("PayPal webhook processing failed", e);
          return new Response(null, { status: 500 });
        }
        return new Response("ok");
      },
    },
  },
});
