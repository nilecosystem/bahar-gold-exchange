import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";

type Lvl = { level: number; name_fa: string; name_en: string; description_fa: string | null; description_en: string | null };

export function KycLadder({ current }: { current?: number }) {
  const { t, lang } = useI18n();
  const [levels, setLevels] = useState<Lvl[]>([]);
  useEffect(() => {
    supabase.from("kyc_levels").select("level,name_fa,name_en,description_fa,description_en").eq("active", true).order("sort").order("level")
      .then(({ data }) => setLevels(data ?? []));
  }, []);
  if (!levels.length) return null;
  return (
    <ol className="space-y-2">
      {levels.map((l) => {
        const done = current !== undefined && current >= l.level;
        const next = current !== undefined && l.level === current + 1;
        return (
          <li key={l.level} className={`rounded-lg border p-3 text-sm ${next ? "border-primary bg-primary/10" : done ? "border-primary/40 bg-card" : "border-border bg-card/60"}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">{t("kycLevel")} {l.level}: {lang === "fa" ? l.name_fa : l.name_en}</span>
              {done && <span className="text-xs text-primary">{t("levelReached")}</span>}
              {next && <span className="text-xs font-semibold text-primary">{t("levelNext")}</span>}
            </div>
            {(lang === "fa" ? l.description_fa : l.description_en) && <p className="mt-1 text-xs text-muted-foreground">{lang === "fa" ? l.description_fa : l.description_en}</p>}
          </li>
        );
      })}
    </ol>
  );
}
