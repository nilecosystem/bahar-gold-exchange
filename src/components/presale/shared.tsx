import { useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useI18n, type DictKey } from "@/lib/i18n";
import { presaleErrorKey } from "@/lib/presale";
import { supabase } from "@/integrations/supabase/client";

export const card = "space-y-4 rounded-xl border border-border bg-card p-4 md:p-5";
export const sel = "h-9 rounded-md border border-input bg-background px-2 text-sm";

/** Invalidates every presale query (admin and public) after a change. */
export function usePresaleRefresh() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["presale"] });
}

/** Runs a database call and reports a translated toast; returns true on success. */
export function usePresaleRun() {
  const { t } = useI18n();
  const refresh = usePresaleRefresh();
  return async (fn: () => PromiseLike<{ error: { message: string } | null }>, okKey: DictKey = "saved") => {
    const { error } = await fn();
    if (error) { toast.error(t(presaleErrorKey(error.message))); refresh(); return false; }
    toast.success(t(okKey)); refresh(); return true;
  };
}

const TONE: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  active: "default", approved: "default", verified: "default", confirmed: "default", allocated: "default", distributed: "default", payment_verified: "default",
  cancelled: "destructive", rejected: "destructive", expired: "secondary", archived: "secondary", on_hold: "secondary",
};
export function StatusBadge({ status, prefix = "slSt_" }: { status: string; prefix?: string }) {
  const { t } = useI18n();
  return <Badge variant={TONE[status] ?? "outline"}>{t(`${prefix}${status}` as DictKey)}</Badge>;
}

/** Sensitive-action confirmation, optionally collecting a note (required when `requireNote`). */
export function ConfirmAction({ trigger, title, description, confirmLabel, onConfirm, withNote, requireNote, destructive }: {
  trigger: ReactNode; title: string; description?: string; confirmLabel?: string;
  onConfirm: (note: string) => Promise<boolean | void>; withNote?: boolean; requireNote?: boolean; destructive?: boolean;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const go = async () => {
    if (requireNote && !note.trim()) { toast.error(t("slErr_NOTE_REQUIRED")); return; }
    setBusy(true);
    const ok = await onConfirm(note.trim());
    setBusy(false);
    if (ok !== false) { setOpen(false); setNote(""); }
  };
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description ?? t("slConfirmHint")}</AlertDialogDescription>
        </AlertDialogHeader>
        {(withNote || requireNote) && (
          <div className="space-y-1">
            <Label htmlFor="confirm-note">{requireNote ? t("slNoteRequired") : t("slNoteOptional")}</Label>
            <Textarea id="confirm-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
          </div>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>{t("cancel")}</AlertDialogCancel>
          <Button variant={destructive ? "destructive" : "gold"} onClick={go} disabled={busy}>
            {busy && <Loader2 className="animate-spin" />}{confirmLabel ?? t("slConfirm")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function Field({ label, htmlFor, hint, children, className }: { label: string; htmlFor?: string | undefined; hint?: string | undefined; children: ReactNode; className?: string | undefined }) {
  return (
    <div className={`space-y-1 ${className ?? ""}`}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** Parses an optional positive decimal input; undefined = invalid, null = empty. */
/** Optional RPC note argument (omitted when empty, as exactOptionalPropertyTypes requires). */
export const noteArg = (note: string | undefined) => (note ? { _note: note } : {});

export function optPositive(v: string): number | null | undefined {
  const s = v.replace(/[,\s]/g, "");
  if (!s) return null;
  if (!/^\d+(\.\d+)?$/.test(s)) return undefined;
  const n = Number(s);
  return n > 0 ? n : undefined;
}

/** Admin-configured KYC levels (never hardcoded). */
export function useKycLevels() {
  return useQuery({
    queryKey: ["presale", "kyc-levels"],
    queryFn: async () => (await supabase.from("kyc_levels").select("level,name_fa,name_en").order("level")).data ?? [],
  }).data ?? [];
}
