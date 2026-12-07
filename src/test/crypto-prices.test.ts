import { describe, expect, it } from 'vitest';
import { usdSpotPrice, rialSettlement, investmentQuote } from '@/lib/crypto-prices';
describe('market-priced payment conversion', () => {
 it('uses the independent USDT price instead of a one-dollar peg', () => {
  expect(usdSpotPrice(100,0.99)).toBe(99);
  expect(usdSpotPrice(100,1.01)).toBe(101);
 });
 it('does not calculate with missing or invalid market rates', () => {
  expect(usdSpotPrice(100,0)).toBeNull();
  expect(usdSpotPrice(100,NaN)).toBeNull();
 });
 it('shows rial as exactly ten times the frozen toman settlement', () => expect(rialSettlement(123400)).toBe(1234000));
 it('rejects an unavailable investment payment quote instead of inventing an amount', () => {
  expect(investmentQuote(null)).toBeNull();
  expect(investmentQuote({amount_due:0,amount_usd:100,currency:'BTC',destination:'x',quoted_at:'2026-12-06'})).toBeNull();
 });
});