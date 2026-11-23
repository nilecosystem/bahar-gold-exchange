import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Coins } from "lucide-react";
import { useI18n, type DictKey } from "@/lib/i18n";
import { pick } from "@/lib/landing";
import { publicTokensQuery, networkLabel, tokenSlug, formatSupply } from "@/lib/tokens";
import { TokenImage, TokenStatusBadge } from "@/components/TokenCards";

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
    <main className="mx-auto max-w-6xl px-4 py-12">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald">{t("tdKicker")}</p>
      <h1 className="text-gold-gradient mt-1 text-3xl font-extrabold md:text-5xl">{t("tdTitle")}</h1>
      <p className="mt-3 max-w-3xl leading-7 text-muted-foreground">{t("tdSub")}</p>
      {isFetched && tokens.length === 0 && <p className="glass mt-8 rounded-xl border border-dashed border-primary/50 p-6 text-muted-foreground">{t("tdEmpty")}</p>}
      <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {tokens.map((tk, i) => (
          <li key={tk.id}>
            <Link to="/tokens/$symbol" params={{ symbol: tokenSlug(tk.symbol) }} className="glass group flex h-full flex-col rounded-2xl border border-border p-5 transition hover:-translate-y-1 hover:border-primary/60">
              <div className="flex items-center gap-4">
                <TokenImage token={tk} featured={i === 0} className="size-20 shrink-0" />
                <div className="min-w-0">
                  <h2 className="text-lg font-extrabold">{tk.name}</h2>
                  <p className="font-mono text-sm text-primary" dir="ltr">{tk.symbol}</p>
                  <div className="mt-1"><TokenStatusBadge status={tk.status} /></div>
                </div>
              </div>
              {(tk.description_fa || tk.description_en) && <p className="mt-4 line-clamp-3 text-sm leading-6 text-muted-foreground">{pick(lang, tk.description_fa, tk.description_en)}</p>}
              <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
                <div><dt className="text-muted-foreground">{t("tkNetwork")}</dt><dd className="font-semibold" dir="ltr">{networkLabel(tk.network) ?? t("tkNotConfigured")}</dd></div>
                <div><dt className="text-muted-foreground">{t("tkMaxSupply")}</dt><dd className="font-semibold" dir="ltr">{formatSupply(tk.max_supply, lang) ?? t("tkNotConfigured")}</dd></div>
                <div className="col-span-2"><dt className="text-muted-foreground">{t("tkContract")}</dt><dd className="font-semibold" dir="ltr">{tk.contract_address && tk.contract_public ? `${tk.contract_address.slice(0, 8)}…${tk.contract_address.slice(-6)}` : t(`tkCs_${tk.contract_status}` as DictKey)}</dd></div>
              </dl>
              <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-primary">{t("tdOpen")} <ArrowRight className="size-4 rtl:rotate-180" /></span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-8 flex items-center gap-2 text-xs text-muted-foreground"><Coins className="size-4 text-primary" />{t("tdNote")}</p>
    </main>
  );
}
