export const DISPLAY_CURRENCIES = ['USD', 'USDT', 'GBP', 'EUR', 'AED', 'IRR', 'TOMAN', 'BTC', 'TRX', 'XRP'] as const;
export function visibleCurrencies(usdOnly: boolean, selected: readonly string[]) {
  return usdOnly ? ['USD'] : DISPLAY_CURRENCIES.filter(c => selected.includes(c));
}
export function equivalent(usd: number, unitsPerUsd: number) {
  return Number.isFinite(usd) && usd >= 0 && Number.isFinite(unitsPerUsd) && unitsPerUsd > 0 ? usd * unitsPerUsd : null;
}
export function canActivate(paymentStatus: string, execution: string, planActive: boolean) {
  return paymentStatus === 'verified' && execution.trim().length > 0 && planActive;
}
export function canSubmitDeposit(status: string, paymentStatus: string) {
  return status === 'new' && ['unpaid', 'awaiting'].includes(paymentStatus);
}
export function validNetworkAsset(asset: string, network: string) {
  const allowed: Record<string, string[]> = { USDT: ['TRC20','BEP20','ERC20'], USDC: ['ERC20','BEP20','Solana','Polygon'], EURT: ['ERC20'], BTC: ['Bitcoin'], TRX: ['TRC20'], XRP: ['XRP'], ETH: ['ERC20'], BNB: ['BEP20'], SOL: ['Solana'] };
  return allowed[asset]?.includes(network) ?? false;
}
export function validConsultationUrl(value: string) {
  try { const u = new URL(value); return u.protocol === 'https:' && u.hostname === 'wa.me'; } catch { return false; }
}
/** Which investor email (if any) a stored request state should trigger. */
export function investEmailStage(status: string, paymentStatus: string): 'active' | 'rejected' | 'verified' | null {
  if (status === 'active') return 'active';
  if (status === 'rejected' || paymentStatus === 'rejected') return 'rejected';
  if (paymentStatus === 'verified') return 'verified';
  return null;
}
