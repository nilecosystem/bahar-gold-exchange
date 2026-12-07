/** OKX tickers are quoted in USDT; conversion requires an independently sourced USDT/USD price. */
export function usdSpotPrice(usdtPrice: number, usdtUsd: number): number | null {
 if (!Number.isFinite(usdtPrice) || usdtPrice <= 0 || !Number.isFinite(usdtUsd) || usdtUsd <= 0) return null;
 return usdtPrice * usdtUsd;
}
export function rialSettlement(toman: number) { return toman * 10; }
export type InvestmentQuote = { amount_due: number; currency: string; amount_usd: number; destination: string; quoted_at: string };
export function investmentQuote(value: unknown): InvestmentQuote | null {
 if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
 const q = value as Record<string, unknown>;
 if (typeof q['amount_due'] !== 'number' || !Number.isFinite(q['amount_due']) || q['amount_due'] <= 0 || typeof q['amount_usd'] !== 'number' || !Number.isFinite(q['amount_usd']) || q['amount_usd'] <= 0 || typeof q['currency'] !== 'string' || typeof q['destination'] !== 'string' || typeof q['quoted_at'] !== 'string') return null;
 return {amount_due:q['amount_due'],currency:q['currency'],amount_usd:q['amount_usd'],destination:q['destination'],quoted_at:q['quoted_at']};
}