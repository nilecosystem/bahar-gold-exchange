import { describe, expect, it } from 'vitest';
import { tradeStage, tradeWaiting, validTradeEvidence } from '@/lib/crypto-trade';
describe('crypto trade confirmation rules', () => {
 it('first buy confirmation requires customer evidence, never an awaiting-deposit order', () => {
  expect(tradeStage('buy','pending_payment')).toBeNull();
  expect(tradeStage('buy','awaiting_review')).toBe('verify');
 });
 it('second buy confirmation comes only after receipt verification', () => {
  expect(tradeStage('buy','paid')).toBe('complete');
  expect(tradeStage('buy','sent')).toBeNull();
 });
 it('sell confirmations separate deposit verification from payout', () => {
  expect(tradeStage('sell','accepted')).toBeNull();
  expect(tradeStage('sell','deposited')).toBe('verify');
  expect(tradeStage('sell','verified')).toBe('complete');
 });
 it('wait notices stop after the customer submits evidence', () => {
  expect(tradeWaiting('buy','pending_payment')).toBe(true);
  expect(tradeWaiting('buy','awaiting_review')).toBe(false);
  expect(tradeWaiting('sell','accepted')).toBe(true);
  expect(tradeWaiting('sell','deposited')).toBe(false);
 });
 it('requires a meaningful transfer reference instead of empty evidence', () => {
  expect(validTradeEvidence('')).toBe(false);
  expect(validTradeEvidence('1234567890')).toBe(true);
  expect(validTradeEvidence('a'.repeat(201))).toBe(false);
 });
});