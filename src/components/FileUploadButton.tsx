import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Upload } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { uploadAccept, uploadProblem, uploadSiteFile, type UploadKind } from "@/lib/uploads";

/** Admin button that uploads a file to site storage and hands back its link. */
export function FileUploadButton({ kind, folder, onUploaded, label }: { kind: UploadKind; folder: string; onUploaded: (url: string) => void | Promise<void>; label?: string }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  return (
    <label className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-input px-3 text-sm hover:bg-accent ${busy ? "pointer-events-none opacity-60" : ""}`}>
      {busy ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
      {busy ? t("upUploading") : label ?? t(kind === "logo" ? "upLogo" : "upFile")}
      <input type="file" accept={uploadAccept(kind)} className="hidden" disabled={busy} onChange={async (e) => {
        const f = e.target.files?.[0]; e.target.value = "";
        if (!f) return;
        const p = uploadProblem(f, kind);
        if (p) { toast.error(t(kind === "logo" ? "upBadLogo" : "upBadDoc")); return; }
        setBusy(true);
        try { await onUploaded(await uploadSiteFile(f, folder)); }
        catch { toast.error(t("upFailed")); }
        finally { setBusy(false); }
      }} />
    </label>
  );
}
