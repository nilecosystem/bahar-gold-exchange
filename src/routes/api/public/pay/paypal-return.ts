import { createFileRoute } from "@tanstack/react-router";

const UUID = /^[0-9a-f-]{36}$/i;

/** PayPal sends the buyer back here. It may ask PayPal to capture the approved order, but settlement waits for the signed webhook. */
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
        // A browser visit never cancels or settles a payment: unpaid payments expire, and only
        // PayPal's signed webhook marks a capture completed.
        if (u.searchParams.get("cancel") === "1") return back("cancelled");
        try {
          const r = await syncPaypalPayment(paymentId, "provider_api", { capture: true, settle: false });
          return back(r === "completed" ? "ok" : r === "processing" || r === "pending" ? "pending" : "failed");
        } catch (e) {
          console.error("PayPal return capture failed", e);
          return back("failed");
        }
      },
    },
  },
});
