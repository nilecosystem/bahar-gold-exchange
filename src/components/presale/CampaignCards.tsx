import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CalendarClock, Rocket } from "lucide-react";
import { formatDate, useI18n, type DictKey } from "@/lib/i18n";
import { pick } from "@/lib/landing";
import { currentPhase, displayStatus, formatAmount, publicCampaignsQuery } from "@/lib/presale";
import { tokenSlug } from "@/lib/tokens";

/** Published campaigns (all tokens, or one token when `symbol` is given). Shows an honest empty state when none exist. */
export function CampaignCards({ symbol }: { symbol?: string }) {
  const { t, lang } = useI18n();
  const { data = [], isFetched } = useQuery(publicCampaignsQuery(symbol));
  if (!isFetched) return null;
  if (data.length === 0) return <p className="glass rounded-2xl border border-dashed border-primary/50 p-6 text-center text-muted-foreground">{t("slNoPublicCampaigns")}</p>;
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {data.map((c) => {
        const ph = currentPhase(c.phases);
        const st = displayStatus(c.status, c.starts_at, c.ends_at);
        const img = c.image_url ?? c.token_image;
        return (
          <li key={c.id}>
            <Link to="/presale/$symbol/$campaign" params={{ symbol: tokenSlug(c.symbol), campaign: c.slug }} className="glass flex h-full flex-col gap-3 rounded-2xl border border-border p-5 transition-colors hover:border-primary/60">
              <div className="flex items-center gap-3">
                {img ? <img src={img} alt="" className="size-12 rounded-full object-cover" loading="lazy" /> : <Rocket className="size-10 text-primary" />}
                <div className="min-w-0">
                  <p className="truncate font-bold">{pick(lang, c.title_fa, c.title_en)}</p>
                  <p className="font-mono text-xs text-primary" dir="ltr">{c.symbol}</p>
                </div>
                <span className="ms-auto rounded-full border border-primary/50 px-2 py-0.5 text-xs text-primary">{t(`slPub_${st}` as DictKey)}</span>
              </div>
              {(c.summary_en || c.summary_fa) && <p className="line-clamp-3 text-sm text-muted-foreground">{pick(lang, c.summary_fa, c.summary_en)}</p>}
              <div className="mt-auto space-y-1 text-sm">
                {ph && <p>{pick(lang, ph.name_fa, ph.name_en)}: <b dir="ltr">{ph.price_per_token != null ? `${formatAmount(ph.price_per_token, lang, 12)} ${c.price_currency}` : t("slPriceNotSet")}</b></p>}
                {c.starts_at && <p className="flex items-center gap-1 text-xs text-muted-foreground"><CalendarClock className="size-3.5" />{formatDate(c.starts_at, lang)}{c.ends_at && ` — ${formatDate(c.ends_at, lang)}`}</p>}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
