import { useQuery } from "@tanstack/react-query";
import { Clock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n, type DictKey } from "@/lib/i18n";

/** Names of payment methods the admin marked "coming soon" (no wallet or card details are exposed). */
export function UpcomingPayMethods({ compact = false }: { compact?: boolean }) {
  const { t, lang } = useI18n();
  const { data = [] } = useQuery({
    queryKey: ["upcoming-pay-methods"],
    queryFn: async () => (await supabase.rpc("upcoming_payment_methods")).data ?? [],
  });
  if (!data.length) return null;
  const groups = (["IRR", "USD", "CRYPTO"] as const).map((c) => ({ c, rows: data.filter((m) => m.currency === c) })).filter((g) => g.rows.length);
  return (
    <div className="space-y-3 rounded-lg border border-dashed border-border p-3">
      <p className="flex items-center gap-2 text-sm font-semibold"><Clock className="size-4 text-primary" />{t("pmUpcomingTitle")}</p>
      {groups.map((g) => (
        <div key={g.c}>
          {!compact && <p className="mb-1 text-xs text-muted-foreground">{t(`cur_${g.c}` as DictKey)}</p>}
          <ul className="flex flex-wrap gap-2">
            {g.rows.map((m) => (
              <li key={m.id} className="rounded-full border border-border bg-muted/40 px-3 py-1 text-xs text-muted-foreground">
                {lang === "fa" ? m.name_fa : m.name_en} · <span className="text-primary">{m.requires_license ? t("pmLicensePending") : t("pmComingSoon")}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
