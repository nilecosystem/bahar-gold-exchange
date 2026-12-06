import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { useI18n } from '@/lib/i18n';
import { receiptFileError, receiptUrl, uploadReceipt } from '@/lib/payments/receipts';
import { tradeWaiting, tradeStage, validTradeEvidence } from '@/lib/crypto-trade';

export function TradeWaiting({ side, status }: { side: 'buy' | 'sell'; status: string }) {
 const { t } = useI18n();
 const waiting = tradeWaiting(side, status);
 useEffect(() => {
  if (!waiting) return;
  const timer = window.setInterval(() => {
   if (document.visibilityState === 'visible') toast.info(t('tradeAwaiting'));
  }, 180_000);
  return () => window.clearInterval(timer);
 }, [waiting, t]);
 if (!waiting) return null;
 return <p role="status" className="mt-3 border-s-2 border-primary ps-3 text-sm text-primary">{t('tradeAwaiting')}</p>;
}

export function CryptoTradeEvidence({ side, id }: { side: 'buy' | 'sell'; id: string }) {
 const { t } = useI18n(); const qc = useQueryClient();
 const [reference, setReference] = useState(''); const [file, setFile] = useState<File | null>(null); const [busy, setBusy] = useState(false);
 const send = async () => {
  if (!validTradeEvidence(reference)) return;
  if (file) { const problem = receiptFileError(file); if (problem) return void toast.error(t(problem)); }
  setBusy(true);
  try {
   const path = file ? await uploadReceipt(file) : null;
   const { error } = await supabase.rpc('crypto_submit_evidence', { _side: side, _id: id, _reference: reference.trim(), ...(path ? { _path: path } : {}) });
   if (error) throw error;
   toast.success(t('tradeEvidenceSent')); setFile(null); setReference(''); await qc.invalidateQueries();
  } catch { toast.error(t('tradeError')); } finally { setBusy(false); }
 };
 return <div className="mt-4 space-y-3">
  <Label htmlFor={`evidence-${id}`}>{t('tradeReference')}</Label>
  <Input id={`evidence-${id}`} dir="ltr" maxLength={200} value={reference} onChange={e => setReference(e.target.value)} />
  <Label htmlFor={`receipt-${id}`}>{t('receiptFile')}</Label>
  <Input id={`receipt-${id}`} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={e => setFile(e.target.files?.[0] ?? null)} />
  <Button disabled={busy || !validTradeEvidence(reference)} onClick={send}>{t('tradeEvidence')}</Button>
 </div>;
}

export function PrivateTradeReceipt({ path }: { path: string | null }) {
 const { t } = useI18n();
 if (!path) return null;
 return <Button className="mt-2" size="sm" variant="outline" onClick={async () => {
  const url = await receiptUrl(path); if (url) window.open(url, '_blank', 'noopener,noreferrer'); else toast.error(t('tradeError'));
 }}>{t('tradeViewReceipt')}</Button>;
}

export function CryptoTradeConfirmation({ side, id, status, currency, due }: { side: 'buy' | 'sell'; id: string; status: string; currency: string; due: number | null }) {
 const { t } = useI18n(); const qc = useQueryClient();
 const [amount, setAmount] = useState(''); const [reference, setReference] = useState(''); const [busy, setBusy] = useState(false);
 const stage = tradeStage(side, status);
 if (!stage) return null;
 if (stage === 'verify' && due == null) return <p className="mt-3 text-destructive">{t('tradeLegacyQuote')}</p>;
 const validAmount = Number.isFinite(Number(amount)) && Number(amount) > 0 && Number(amount) >= (due ?? 0);
 const confirm = async () => {
  if (!window.confirm(t('tradeConfirmNotice'))) return;
  setBusy(true);
  const { error } = await supabase.rpc('crypto_admin_confirm', { _side: side, _id: id, _stage: stage, _amount: stage === 'verify' ? Number(amount) : 0, _reference: reference.trim() });
  setBusy(false);
  if (error) return void toast.error(t('tradeError'));
  setAmount(''); setReference(''); toast.success(t('saved')); await qc.invalidateQueries();
 };
 return <div className="mt-3 space-y-3 border-t border-border pt-3">
  <p className="text-xs leading-6 text-muted-foreground">{t('tradeConfirmNotice')}</p>
  {stage === 'verify' && <div><Label htmlFor={`verify-amount-${id}`}>{t('tradeReceived')} · {currency}</Label><Input id={`verify-amount-${id}`} type="number" min={0} step="any" value={amount} onChange={e => setAmount(e.target.value)} /></div>}
  <Label htmlFor={`verify-ref-${id}`}>{t(stage === 'verify' ? 'tradeVerification' : 'tradePayout')}</Label>
  <Input id={`verify-ref-${id}`} dir="ltr" maxLength={200} value={reference} onChange={e => setReference(e.target.value)} />
  <Button disabled={busy || !validTradeEvidence(reference) || (stage === 'verify' && !validAmount)} onClick={confirm}>{t(stage === 'verify' ? 'tradeVerify' : 'tradeComplete')}</Button>
 </div>;
}