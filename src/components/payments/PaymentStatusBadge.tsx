import { Badge } from "@/components/ui/badge";
import { useI18n, type DictKey } from "@/lib/i18n";
import type { PaymentStatus } from "@/lib/payments/rules";

/** One badge style per payment status, shared by checkout, orders and admin. */
export function PaymentStatusBadge({ status, mode }: { status: PaymentStatus; mode?: string }) {
  const { t } = useI18n();
  const variant = status === "completed" ? "default" : status === "failed" || status === "expired" || status === "cancelled" ? "destructive" : "secondary";
  return (
    <span className="inline-flex items-center gap-1">
      <Badge variant={variant}>{t(`ps_${status}` as DictKey)}</Badge>
      {mode === "sandbox" && <Badge variant="outline">{t("modeSandbox")}</Badge>}
    </span>
  );
}
