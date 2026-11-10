import { describe, expect, it } from 'vitest';
import { visibleCurrencies, equivalent, canActivate, validNetworkAsset, canSubmitDeposit, investEmailStage } from './commerce-rules';
describe('commerce rules', () => {
  it('one USD-only checkbox hides every other unit', () => { expect(visibleCurrencies(true, ['USD','IRR','BTC','GBP'])).toEqual(['USD']); });
  it('restores previous selections without deleting prices', () => { expect(visibleCurrencies(false, ['USD','IRR'])).toEqual(['USD','IRR']); });
  it('rial is ten times toman', () => { expect(equivalent(10, 100000 * 10)).toBe(10000000); });
  it('never fabricates a missing quote', () => { expect(equivalent(10, 0)).toBeNull(); });
  it('verified payment alone cannot activate a plan', () => { expect(canActivate('verified', '', true)).toBe(false); });
  it('execution requires verified payment', () => { expect(canActivate('unpaid', 'OKX-123', true)).toBe(false); });
  it('disabled plan cannot activate', () => { expect(canActivate('verified', 'OKX-123', false)).toBe(false); });
  it('a customer can report a deposit on a new unpaid request', () => { expect(canSubmitDeposit('new', 'unpaid')).toBe(true); });
  it('a reported deposit remains pending and cannot activate the plan', () => { expect(canActivate('awaiting', 'execution-123', true)).toBe(false); });
  it('a verified receipt and actual execution allow activation', () => { expect(canActivate('verified', 'execution-123', true)).toBe(true); });
  it('a verified request cannot accept customer deposit edits', () => { expect(canSubmitDeposit('new', 'verified')).toBe(false); });
  it('an active investment cannot accept customer deposit edits', () => { expect(canSubmitDeposit('active', 'awaiting')).toBe(false); });
  it('USDT accepts exactly the requested three networks', () => { for (const n of ['TRC20','BEP20','ERC20']) expect(validNetworkAsset('USDT',n)).toBe(true); expect(validNetworkAsset('USDT','Bitcoin')).toBe(false); });
  it('Bitcoin is not implicitly an ERC20 token', () => { expect(validNetworkAsset('BTC','ERC20')).toBe(false); });
});
describe('investEmailStage', () => {
  it('emails activation only when the plan is active', () => expect(investEmailStage('active', 'verified')).toBe('active'));
  it('emails receipt confirmation once payment is verified', () => expect(investEmailStage('new', 'verified')).toBe('verified'));
  it('emails a rejection', () => expect(investEmailStage('rejected', 'rejected')).toBe('rejected'));
  it('sends no status email while awaiting review', () => expect(investEmailStage('new', 'awaiting')).toBeNull());
});
