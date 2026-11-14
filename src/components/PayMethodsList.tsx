import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { UpcomingPayMethods } from "@/components/UpcomingPayMethods";

export function PayMethodsList() {
  const { t, lang } = useI18n();
  const [rows, setRows] = useState<{ id: string; name_fa: string; name_en: string; min_kyc_level: number }[]>([]);
  useEffect(() => {
    supabase.from("payment_methods").select("id,name_fa,name_en,min_kyc_level").eq("enabled", true).order("sort").then(({ data }) => setRows(data ?? []));
  }, []);
  return (
    <div className="space-y-3">
    <ul className="space-y-2">
      {rows.map((m) => (
        <li key={m.id} className="flex items-center justify-between rounded-lg border border-border bg-card p-3 text-sm">
          <span className="font-semibold">{lang === "fa" ? m.name_fa : m.name_en}</span>
          <span className="text-xs text-muted-foreground">{t("kycLevel")} {m.min_kyc_level}+</span>
        </li>
      ))}
    </ul>
    <UpcomingPayMethods />
    </div>
  );
}
