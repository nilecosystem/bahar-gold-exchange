import { resolveCallbackOrigin } from "@/lib/payment-origin";
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { investEmailStage } from "@/lib/commerce-rules";

// Investor emails: each send goes to the request owner's registered address only, with a fixed template.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function safeOrigin(origin: unknown): string | undefined {
  // Only approved site addresses may appear in customer emails.
  return resolveCallbackOrigin(origin, null) ?? undefined;
}

type EmailOutcome = { emailed: boolean; reason?: string };

async function send(template: string, to: string | null | undefined, data: Record<string, unknown>, key: string): Promise<EmailOutcome> {
  if (!to) return { emailed: false, reason: "no_email" };
  try {
    const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
    const r = await sendTemplateEmail(template, to, { templateData: data, idempotencyKey: key });
    return r.sent ? { emailed: true } : { emailed: false, reason: r.reason };
  } catch (e) {
    console.error("[invest-email]", template, e);
    return { emailed: false, reason: "send_failed" };
  }
}

export const submitInvestDeposit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: { id: string; method: string; amount: number; reference: string; origin: string }) => {
    if (!UUID.test(i.id) || !/^[A-Za-z0-9_-]{1,100}$/.test(i.method)) throw new Error("invalid_request");
    const amount = Number(i.amount);
    const reference = String(i.reference ?? "").trim();
    if (!Number.isFinite(amount) || amount <= 0) throw new Error("invalid_amount");
    if (!reference || reference.length > 200) throw new Error("invalid_reference");
    return { id: i.id, method: i.method, amount, reference, origin: safeOrigin(i.origin) };
  })
  .handler(async ({ data, context }) => {
    const sb = context.supabase;
    // The owner-scoped RPC enforces ownership, eligibility and that nothing is marked as verified.
    const { error } = await sb.rpc("submit_invest_deposit", { _id: data.id, _method: data.method, _amount: data.amount, _reference: data.reference });
    if (error) throw new Error(error.message);

    const [{ data: req }, { data: method }, { data: profile }] = await Promise.all([
      sb.from("invest_requests").select("id,user_id,deposit_submitted_at,invest_plans(name_en)").eq("id", data.id).maybeSingle(),
      sb.from("payment_methods").select("name_en,asset,currency,network").eq("id", data.method).maybeSingle(),
      sb.from("profiles").select("email,full_name").eq("id", context.userId).maybeSingle(),
    ]);
    if (!req || req.user_id !== context.userId) return { emailed: false, reason: "not_found" } satisfies EmailOutcome;
    const unit = method?.asset ?? method?.currency ?? "";
    // Send only to the account's confirmed address, never to an unverified sign-in claim.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: account } = await supabaseAdmin.auth.admin.getUserById(context.userId);
    const to = account.user?.email_confirmed_at ? account.user.email : undefined;
    return send(
      "invest-deposit-received",
      to,
      {
        name: profile?.full_name ?? undefined,
        plan: (req.invest_plans as { name_en?: string } | null)?.name_en,
        amount: `${data.amount} ${unit}`.trim(),
        method: method ? [method.name_en, method.network].filter(Boolean).join(" · ") : undefined,
        reference: data.reference,
        requestId: data.id.slice(0, 8),
        url: data.origin ? `${data.origin}/invest` : undefined,
      },
      `invest-deposit-received-${data.id}-${req.deposit_submitted_at ?? ""}`,
    );
  });

export const notifyInvestPaymentUpdate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: { id: string; origin: string }) => {
    if (!UUID.test(i.id)) throw new Error("invalid_request");
    return { id: i.id, origin: safeOrigin(i.origin) };
  })
  .handler(async ({ data, context }): Promise<EmailOutcome> => {
    const sb = context.supabase;
    const { data: isAdmin } = await sb.rpc("has_role", { _role: "admin", _user_id: context.userId });
    if (!isAdmin) throw new Error("forbidden");

    const { data: req } = await sb
      .from("invest_requests")
      .select("id,user_id,status,payment_status,paid_amount,paid_asset,payment_reference,execution_reference,invest_plans(name_en)")
      .eq("id", data.id)
      .maybeSingle();
    if (!req) return { emailed: false, reason: "not_found" };

    // Email only on the stored, guarded state — never on what the browser claims.
    const stage = investEmailStage(req.status, req.payment_status);
    if (!stage) return { emailed: false, reason: "no_customer_update" };

    const { data: profile } = await sb.from("profiles").select("email,full_name").eq("id", req.user_id).maybeSingle();
    return send(
      "invest-payment-update",
      profile?.email,
      {
        name: profile?.full_name ?? undefined,
        plan: (req.invest_plans as { name_en?: string } | null)?.name_en,
        stage,
        amount: stage !== "rejected" && req.paid_amount != null ? `${req.paid_amount} ${req.paid_asset ?? ""}`.trim() : undefined,
        reference: stage === "active" ? req.execution_reference ?? undefined : stage === "verified" ? req.payment_reference ?? undefined : undefined,
        requestId: req.id.slice(0, 8),
        url: data.origin ? `${data.origin}/invest` : undefined,
      },
      `invest-payment-update-${req.id}-${stage}`,
    );
  });
