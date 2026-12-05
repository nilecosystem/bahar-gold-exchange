export function tradeWaiting(side: 'buy' | 'sell', status: string) {
  return side === 'buy' ? status === 'pending_payment' : status === 'accepted';
}
export function tradeStage(side: 'buy' | 'sell', status: string): 'verify' | 'complete' | null {
  if (status === (side === 'buy' ? 'awaiting_review' : 'deposited')) return 'verify';
  if (status === (side === 'buy' ? 'paid' : 'verified')) return 'complete';
  return null;
}
export function validTradeEvidence(reference: string) {
  return reference.trim().length >= 10 && reference.trim().length <= 200;
}