import { createFileRoute } from "@tanstack/react-router";

const UUID = /^[0-9a-f-]{36}$/i;

/** PayPal sends the buyer back here. We only trust what PayPal's API reports for the order we created. */
export const Route = createFileRoute("/api/public/pay/paypal-return")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        const u = new URL(request.url);
        const paymentId = u.searchParams.get("payment") ?? "";
        const token = u.searchParams.get("token") ?? "";
        const back = (s: string) => new Response(null, { status: 302, headers: { Location: `/orders?pay=${s}` } });
        if (!UUID.test(paymentId) || !/^[A-Z0-9]{8,40}$/.test(token)) return back("failed");
        const { loadPaypalContext, syncPaypalPayment } = await import("@/lib/payments/sync.server");
        const ctx = await loadPaypalContext(paymentId);
        if (!ctx || ctx.p.provider_ref !== token) return back("failed");
        if (u.searchParams.get("cancel") === "1") {
          if (["created", "pending"].includes(ctx.p.status)) {
            await ctx.db.rpc("payment_provider_update", { _payment: paymentId, _status: "cancelled", _provider_ref: null as never, _event: "buyer_cancelled", _detail: {}, _failure: "cancelled_at_paypal" });
          }
          return back("cancelled");
        }
        try {
          const r = await syncPaypalPayment(paymentId, "provider_api", { capture: true });
          return back(r === "completed" ? "ok" : r === "processing" || r === "pending" ? "pending" : "failed");
        } catch (e) {
          console.error("PayPal return capture failed", e);
          return back("failed");
        }
      },
    },
  },
});
