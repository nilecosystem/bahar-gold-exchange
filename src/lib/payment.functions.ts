import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const startPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: { orderId: string; origin: string }) => i)
  .handler(async ({ data, context }) => {
    const { data: order } = await context.supabase.from("orders").select("id,total,status,user_id").eq("id", data.orderId).single();
    if (!order || order.user_id !== context.userId) throw new Error("order_not_found");
    if (order.status !== "pending_payment") throw new Error("already_paid");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: gw } = await supabaseAdmin.from("payment_gateways").select("*").eq("enabled", true).eq("provider", "zarinpal").limit(1).maybeSingle();
    if (!gw?.merchant_id) throw new Error("no_gateway");
    const host = gw.sandbox ? "sandbox.zarinpal.com" : "payment.zarinpal.com";
    const callback = `${data.origin}/api/public/pay/zarinpal?order=${order.id}`;
    const r = await fetch(`https://${host}/pg/v4/payment/request.json`, {
      method: "POST", headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ merchant_id: gw.merchant_id, amount: Math.round(Number(order.total) * 10), callback_url: callback, description: `Order ${order.id.slice(0, 8)}` }),
    });
    const j = await r.json().catch(() => null);
    const authority = j?.data?.authority;
    if (!authority) throw new Error("gateway_error");
    await supabaseAdmin.from("orders").update({ pay_authority: authority }).eq("id", order.id);
    return { url: `https://${host}/pg/StartPay/${authority}` };
  });
