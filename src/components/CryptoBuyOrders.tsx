import { useQuery } from '@tanstack/react-query';
import { useUser } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { supabase } from '@/integrations/supabase/client';
import { CryptoTradeEvidence, PrivateTradeReceipt, TradeWaiting } from './CryptoTradeEvidence';
import type { Database } from '@/integrations/supabase/types';

export type CryptoBuyOrder = Database['public']['Tables']['crypto_orders']['Row'];
export function CryptoBuyOrderDetails({ order: o }: { order: CryptoBuyOrder }) {
 const { t } = useI18n();
 return <article className="rounded-lg border border-border p-4 text-sm">
  <div className="flex flex-wrap justify-between gap-2"><b dir="ltr">{o.coin_qty} {o.symbol}</b><span className="text-primary">{t(`coSt_${o.status}` as never)}</span></div>
  <p className="mt-2 break-all" dir="ltr">{o.receive_wallet}</p>
  {o.status === 'pending_payment' && <>
   {o.pay_to_details && o.amount_due ? <><p className="mt-3 font-semibold" dir="ltr">{o.amount_due} {o.pay_currency}</p><p className="mt-2 whitespace-pre-wrap break-all" dir="ltr">{o.pay_to_details}</p><TradeWaiting side="buy" status={o.status} /><CryptoTradeEvidence side="buy" id={o.id} /></> : <p className="mt-3 text-muted-foreground">{t('tradeLegacyQuote')}</p>}
  </>}
  {o.status === 'awaiting_review' && <p className="mt-3 text-muted-foreground" role="status">{t('tradeReview')}</p>}
  {o.receipt_reference && <p className="mt-2 break-all" dir="ltr">{o.receipt_reference}</p>}
  <PrivateTradeReceipt path={o.receipt_path} />
  {o.payout_reference && <p className="mt-2 break-all" dir="ltr">{o.payout_reference}</p>}
 </article>;
}
export function CryptoBuyOrders() {
 const { user } = useUser(); const { t } = useI18n();
 const { data = [], error } = useQuery({ queryKey: ['my-crypto-orders', user?.id], enabled: !!user, refetchInterval: 30_000, queryFn: async () => {
  if (!user) return [];
  const { data, error } = await supabase.from('crypto_orders').select('*').eq('user_id', user.id).order('created_at', { ascending: false }); if (error) throw error; return data ?? [];
 }});
 if (!user || (!data.length && !error)) return null;
 return <section className="mt-8 space-y-3"><h2 className="text-xl font-bold">{t('tradeMine')}</h2>{error && <p>{t('tradeNoData')}</p>}{data.map(o => <CryptoBuyOrderDetails key={o.id} order={o} />)}</section>;
}