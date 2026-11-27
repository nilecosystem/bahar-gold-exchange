import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { errorText, useI18n } from "@/lib/i18n";
import { receiptFileError, receiptUrl, uploadReceipt } from "@/lib/payments/receipts";

/** Receipt file + transfer reference form; calls onSubmit with the uploaded storage path. */
export function ReceiptUpload({ id, onSubmit, withReference = true }: { id: string; withReference?: boolean; onSubmit: (path: string, reference: string) => Promise<void> }) {
  const { t } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [ref, setRef] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async () => {
    if (!file) return;
    const bad = receiptFileError(file);
    if (bad) { toast.error(t(bad)); return; }
    setBusy(true);
    try { await onSubmit(await uploadReceipt(file), ref.trim()); }
    catch (e) { toast.error(errorText((e as Error).message, t)); }
    finally { setBusy(false); }
  };
  return (
    <div className="space-y-2">
      <div className="space-y-1"><Label htmlFor={`rf-${id}`}>{t("receiptFile")}</Label>
        <Input id={`rf-${id}`} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></div>
      {withReference && <div className="space-y-1"><Label htmlFor={`rr-${id}`}>{t("receiptRef")}</Label>
        <Input id={`rr-${id}`} dir="ltr" maxLength={200} value={ref} onChange={(e) => setRef(e.target.value)} /></div>}
      <Button variant="gold" className="w-full" disabled={busy || !file || (withReference && !ref.trim())} onClick={send}>{t("receiptSend")}</Button>
    </div>
  );
}

/** Opens a short-lived signed link to a receipt (owner or admin only, enforced by storage rules). */
export function ReceiptLink({ path }: { path: string }) {
  const { t } = useI18n();
  const open = async () => { const u = await receiptUrl(path); if (u) window.open(u, "_blank", "noopener,noreferrer"); else toast.error(t("genericError")); };
  return <button type="button" className="text-primary underline" onClick={open}>{t("receiptView")} ↗</button>;
}
