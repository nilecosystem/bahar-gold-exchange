import { useEffect, useState } from "react";
import { ExternalLink, FileText, Upload } from "lucide-react";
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
  const [preview, setPreview] = useState<string | null>(null);
  const [ref, setRef] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!file || !file.type.startsWith("image/")) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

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
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor={`rf-${id}`} className="flex items-center gap-1.5 text-xs font-semibold">
          <Upload className="size-3.5 text-primary" />
          {t("receiptFile")}
        </Label>
        <Input
          id={`rf-${id}`}
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        {preview && (
          <div className="overflow-hidden rounded-lg border border-border bg-background/60 p-2">
            <p className="mb-1 text-[11px] text-muted-foreground">{t("payReceiptPreview")}</p>
            <img src={preview} alt={t("payReceiptPreview")} className="max-h-48 w-full rounded-md object-contain" />
          </div>
        )}
        {file && !preview && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <FileText className="size-3.5" />
            <span dir="ltr">{file.name}</span>
          </p>
        )}
      </div>
      {withReference && (
        <div className="space-y-1.5">
          <Label htmlFor={`rr-${id}`} className="text-xs font-semibold">{t("receiptRef")}</Label>
          <Input id={`rr-${id}`} dir="ltr" maxLength={200} value={ref} onChange={(e) => setRef(e.target.value)} />
        </div>
      )}
      <Button variant="gold" className="w-full" disabled={busy || !file || (withReference && !ref.trim())} onClick={send}>
        {t("receiptSend")}
      </Button>
    </div>
  );
}

/** Opens a short-lived signed link to a receipt (owner or admin only, enforced by storage rules). */
export function ReceiptLink({ path }: { path: string }) {
  const { t } = useI18n();
  const open = async () => { const u = await receiptUrl(path); if (u) window.open(u, "_blank", "noopener,noreferrer"); else toast.error(t("genericError")); };
  return <button type="button" className="inline-flex items-center gap-1 text-primary underline" onClick={open}>{t("receiptView")} <ExternalLink className="size-3" /></button>;
}

/** Inline receipt thumbnail preview via short-lived signed URL, with fallback open link for PDFs. */
export function ReceiptPreview({ path }: { path: string }) {
  const { t } = useI18n();
  const [url, setUrl] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const isPdf = path.toLowerCase().endsWith(".pdf");

  useEffect(() => {
    let active = true;
    setImgFailed(false);
    receiptUrl(path).then((u) => { if (active) setUrl(u); });
    return () => { active = false; };
  }, [path]);

  return (
    <div className="space-y-2 rounded-lg border border-border bg-surface/60 p-2.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-muted-foreground">{t("payReceiptPreview")}</span>
        <ReceiptLink path={path} />
      </div>
      {url && !isPdf && !imgFailed ? (
        <a href={url} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-md border border-border/70 bg-background/60">
          <img
            src={url}
            alt={t("receiptView")}
            className="max-h-56 w-full object-contain transition hover:opacity-90"
            onError={() => setImgFailed(true)}
          />
        </a>
      ) : (
        <p className="text-xs text-muted-foreground">{t("pmReceiptPreviewErr")}</p>
      )}
    </div>
  );
}
