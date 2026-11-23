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
