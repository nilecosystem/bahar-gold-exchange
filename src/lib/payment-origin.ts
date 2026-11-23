/** Site origins the payment gateway may return customers to. */
export const PAYMENT_RETURN_ORIGINS = [
  "https://www.nileecosystem.com",
  "https://nileecosystem.com",
  "https://nileecosystems.lovable.app",
  "https://id-preview--4a010060-82d1-4de0-b800-c90d1712af89.lovable.app",
] as const;

/**
 * Returns the origin to use in the gateway callback, or null when the browser-supplied
 * origin is neither an approved site address nor the address this request actually reached.
 */
export function resolveCallbackOrigin(requested: unknown, requestOrigin: string | null): string | null {
  if (typeof requested !== "string") return null;
  let origin: string;
  try {
    origin = new URL(requested).origin;
  } catch {
    return null;
  }
  if (origin !== requested.replace(/\/+$/, "")) return null;
  if ((PAYMENT_RETURN_ORIGINS as readonly string[]).includes(origin)) return origin;
  if (requestOrigin && origin === requestOrigin) return origin;
  return null;
}

/** Public HTTPS addresses PayPal may deliver webhooks to (admin picks one; never a browser-supplied URL). */
export const PAYPAL_WEBHOOK_ORIGINS = [
  "https://www.nileecosystem.com",
  "https://nileecosystems.lovable.app",
  "https://project--4a010060-82d1-4de0-b800-c90d1712af89.lovable.app",
  "https://project--4a010060-82d1-4de0-b800-c90d1712af89-dev.lovable.app",
] as const;
export const PAYPAL_WEBHOOK_PATH = "/api/public/pay/paypal-webhook";
/** Events the webhook handler acts on. */
export const PAYPAL_WEBHOOK_EVENTS = [
  "CHECKOUT.ORDER.APPROVED",
  "PAYMENT.CAPTURE.COMPLETED",
  "PAYMENT.CAPTURE.PENDING",
  "PAYMENT.CAPTURE.DENIED",
  "PAYMENT.CAPTURE.DECLINED",
  "PAYMENT.CAPTURE.REFUNDED",
  "PAYMENT.CAPTURE.REVERSED",
] as const;
