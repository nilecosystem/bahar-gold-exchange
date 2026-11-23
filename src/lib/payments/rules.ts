/**
 * Client-safe payment rules shared by checkout, admin and tests.
 * The database enforces the same rules (payment_transition_ok, txid_format_ok, create_payment);
 * these copies only drive the UI so it never offers an action the server would reject.
 */
export const PAYMENT_STATUSES = [
  "created", "pending", "awaiting_payment", "processing", "completed", "failed", "expired", "cancelled", "refunded",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

const NEXT: Record<PaymentStatus, readonly PaymentStatus[]> = {
  created: ["pending", "awaiting_payment", "processing", "completed", "failed", "expired", "cancelled"],
  pending: ["processing", "completed", "failed", "expired", "cancelled"],
  awaiting_payment: ["processing", "completed", "failed", "expired", "cancelled"],
  processing: ["completed", "failed", "cancelled"],
  completed: ["refunded"],
  failed: [], expired: [], cancelled: [], refunded: [],
};

export const canTransition = (from: PaymentStatus, to: PaymentStatus) => NEXT[from].includes(to);
export const isOpenStatus = (s: PaymentStatus) => s === "created" || s === "pending" || s === "awaiting_payment" || s === "processing";
export const isFinalStatus = (s: PaymentStatus) => NEXT[s].length === 0;

/** Fee in USD cents-precision, same formula as create_payment(). */
export function paymentFee(amountUsd: number, feePercent: number, feeFixedUsd: number) {
  const fee = Math.round((amountUsd * feePercent / 100 + feeFixedUsd) * 100) / 100;
  return { fee, total: Math.round((amountUsd + fee) * 100) / 100 };
}

export type NetworkFamily = "evm" | "tron" | "bitcoin" | "solana" | "other";

/** Normalise and check a transaction ID for a network family (mirrors txid_format_ok). */
export function normalizeTxid(family: NetworkFamily, raw: string): string | null {
  let tx = raw.trim();
  if (family === "evm" || family === "tron" || family === "bitcoin") tx = tx.toLowerCase();
  if (family === "tron" && tx.startsWith("0x")) tx = tx.slice(2);
  const ok =
    family === "evm" ? /^0x[0-9a-f]{64}$/.test(tx)
    : family === "tron" || family === "bitcoin" ? /^[0-9a-f]{64}$/.test(tx)
    : family === "solana" ? /^[1-9A-HJ-NP-Za-km-z]{64,100}$/.test(tx)
    : /^[A-Za-z0-9]{16,128}$/.test(tx);
  return ok ? tx : null;
}

/** Explorer link from an admin-configured template like https://etherscan.io/tx/{txid}. */
export function explorerTxUrl(template: string | null | undefined, txid: string | null | undefined) {
  if (!template || !txid || !/^https:\/\/\S+\{txid\}/.test(template)) return null;
  return template.replace("{txid}", encodeURIComponent(txid));
}

/** Only names of linked PayPal connection secrets are allowed in provider config. */
export const isPaypalSecretName = (v: unknown): v is string => typeof v === "string" && /^PAYPAL_API_KEY(_[0-9]{1,2})?$/.test(v);

/** PayPal money strings ("10.00") compared to a stored USD amount without float drift. */
export const sameUsd = (value: string | undefined, amount: number) => value != null && /^\d+(\.\d{1,2})?$/.test(value) && Math.round(Number(value) * 100) === Math.round(amount * 100);

/** Human-friendly crypto amount: up to 8 decimals, trailing zeros removed. */
export const formatCryptoAmount = (n: number | string) => {
  const v = Number(n);
  if (!Number.isFinite(v)) return "—";
  return v.toFixed(8).replace(/\.?0+$/, "");
};
