import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/pay/zarinpal")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        const u = new URL(request.url);
        const orderId = u.searchParams.get("order") ?? "";
        const authority = u.searchParams.get("Authority") ?? "";
        const back = (s: string) => Response.redirect(`${u.origin}/orders?pay=${s}`, 302);
        if (u.searchParams.get("Status") !== "OK" || !orderId || !authority) return back("failed");
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: order } = await supabaseAdmin.from("orders").select("id,total,status,pay_authority").eq("id", orderId).maybeSingle();
        // Only verify the authority we issued for this order.
        if (!order || order.pay_authority !== authority) return back("failed");
        if (order.status !== "pending_payment") return back("ok");
        const { data: gw } = await supabaseAdmin.from("payment_gateways").select("*").eq("enabled", true).eq("provider", "zarinpal").limit(1).maybeSingle();
        if (!gw?.merchant_id) return back("failed");
        const host = gw.sandbox ? "sandbox.zarinpal.com" : "payment.zarinpal.com";
        const amount = Math.round(Number(order.total) * 10);
        const r = await fetch(`https://${host}/pg/v4/payment/verify.json`, {
          method: "POST", headers: { "content-type": "application/json", accept: "application/json" },
          body: JSON.stringify({ merchant_id: gw.merchant_id, amount, authority }),
        });
        const j = await r.json().catch(() => null);
        const code = j?.data?.code;
        if (code !== 100 && code !== 101) return back("failed");
        await supabaseAdmin.from("orders").update({ status: "paid", paid_amount: order.total, pay_ref: String(j.data.ref_id ?? ""), paid_at: new Date().toISOString() }).eq("id", order.id);
        return back("ok");
      },
    },
  },
});
