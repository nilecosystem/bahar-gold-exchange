import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Coins } from "lucide-react";
import { useI18n, type DictKey } from "@/lib/i18n";
import { pick } from "@/lib/landing";
import { publicTokensQuery, networkLabel, tokenSlug, formatSupply } from "@/lib/tokens";
import { TokenImage, TokenStatusBadge } from "@/components/TokenCards";
import { Notice, PageHero, Section } from "@/components/LuxuryBlocks";

export const Route = createFileRoute("/tokens/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Token Directory | NILE Ecosystem" },
      { name: "description", content: "Every token in the NILE Ecosystem with its network, supply, contract status, roadmap and documents — maintained by the NILE team." },
      { property: "og:title", content: "Token Directory | NILE Ecosystem" },
      { property: "og:description", content: "Network, supply, contract status, roadmap and documents for each NILE Ecosystem token." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TokenDirectory,
});

function TokenDirectory() {
  const { t, lang } = useI18n();
  const { data: tokens = [], isFetched } = useQuery(publicTokensQuery);
  return (
    <main>
      <PageHero eyebrow={t("tdKicker")} title={t("tdTitle")} description={t("tdSub")} />
      <Section>
        {isFetched && tokens.length === 0 && (
          <Notice tone="gold" title={t("tdTitle")}>
            {t("tdEmpty")}
          </Notice>
        )}
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {tokens.map((tk, i) => (
            <li key={tk.id}>
              <Link
                to="/tokens/$symbol"
                params={{ symbol: tokenSlug(tk.symbol) }}
                className="card-panel group flex h-full flex-col p-6 transition hover:-translate-y-1 hover:border-primary/45"
              >
                <div className="flex items-center gap-4">
                  <div className="relative shrink-0">
                    <div className="pointer-events-none absolute inset-1 -z-10 rounded-full bg-primary/20 blur-lg" />
                    <TokenImage token={tk} featured={i === 0} className="size-20" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-sans text-lg font-semibold text-foreground">{tk.name}</h2>
                    <p className="font-mono text-sm font-semibold text-primary" dir="ltr">{tk.symbol}</p>
                    <div className="mt-1.5"><TokenStatusBadge status={tk.status} /></div>
                  </div>
                </div>
                {(tk.description_fa || tk.description_en) && (
                  <p className="mt-4 line-clamp-3 text-sm leading-6 text-muted-foreground">
                    {pick(lang, tk.description_fa, tk.description_en)}
                  </p>
                )}
                <dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-border/70 bg-surface/60 p-3.5 text-xs">
                  <div>
                    <dt className="text-muted-foreground">{t("tkNetwork")}</dt>
                    <dd className="mt-0.5 font-semibold text-foreground" dir="ltr">
                      {networkLabel(tk.network) ?? t("tkNotConfigured")}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">{t("tkMaxSupply")}</dt>
                    <dd className="tabular mt-0.5 font-semibold text-foreground" dir="ltr">
                      {formatSupply(tk.max_supply, lang) ?? t("tkNotConfigured")}
                    </dd>
                  </div>
                  <div className="col-span-2 border-t border-border/60 pt-2">
                    <dt className="text-muted-foreground">{t("tkContract")}</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-foreground" dir="ltr">
                      {tk.contract_address && tk.contract_public
                        ? `${tk.contract_address.slice(0, 8)}…${tk.contract_address.slice(-6)}`
                        : t(`tkCs_${tk.contract_status}` as DictKey)}
                    </dd>
                  </div>
                </dl>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-primary group-hover:underline">
                  {t("tdOpen")} <ArrowRight className="size-4 rtl:rotate-180" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-8 flex items-center gap-2 text-xs text-muted-foreground">
          <Coins className="size-4 text-primary" />
          {t("tdNote")}
        </p>
      </Section>
    </main>
  );
}
