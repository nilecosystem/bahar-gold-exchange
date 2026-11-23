import { Link } from "@tanstack/react-router";
import { ArrowRight, CalendarClock, Eye, FlaskConical, Globe2, Landmark, ShieldAlert, ShieldCheck, Wallet } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Progress } from "@/components/ui/progress";
import { formatDate, useI18n, type DictKey } from "@/lib/i18n";
import { pick } from "@/lib/landing";
import { countryName, tokenSlug } from "@/lib/tokens";
import { TokenFactsCard, TokenImage } from "@/components/TokenCards";
import { currentPhase, displayStatus, formatAmount, type PublicCampaign } from "@/lib/presale";
import { PurchasePanel } from "./PurchasePanel";
import { useSiteFileSrc } from "@/lib/uploads";

const sec = "border-b border-border py-10 md:py-12";
const H = ({ children, id }: { children: React.ReactNode; id?: string }) => <h2 id={id} className="text-gold-gradient scroll-mt-24 text-2xl font-extrabold md:text-3xl">{children}</h2>;

/** Customer-facing campaign page. Every value comes from the database; unset values say so instead of being filled in. */
export function CampaignView({ data }: { data: PublicCampaign }) {
  const { t, lang } = useI18n();
  const { campaign: c, token, phases } = data;
  const phase = currentPhase(phases);
  const st = displayStatus(c.status, c.starts_at, c.ends_at);
  const totalAlloc = phases.reduce((s, p) => s + Number(p.allocation ?? 0), 0);
  const totalSold = phases.reduce((s, p) => s + Number(p.sold ?? 0), 0);
  const kycLevel = Math.max(c.kyc_required ? c.min_kyc_level : 0, phase?.min_kyc_level ?? 0);
  const text = (fa: string | null | undefined, en: string | null | undefined) => pick(lang, fa, en);
  const imageSrc = useSiteFileSrc(c.image_url, !!data.preview);
  return (
    <main>
      {data.preview && (
        <p className="flex items-center justify-center gap-2 bg-primary/15 px-4 py-2 text-center text-sm font-semibold text-primary">
          <Eye className="size-4" />{t("slPreviewBanner")}{c.sandbox && <><FlaskConical className="size-4" />{t("slSandbox")}</>}
        </p>
      )}
      <section className="relative isolate overflow-hidden border-b border-emerald/30">
        <div className="bg-nile-hero absolute inset-0 -z-10" />
        <div className="mx-auto grid max-w-6xl items-start gap-8 px-4 py-10 md:grid-cols-[3fr_2fr] md:py-14">
          <div className="space-y-4 text-center md:text-start">
            <Link to="/presale/$symbol" params={{ symbol: tokenSlug(token.symbol) }} className="inline-flex items-center gap-1 text-sm text-primary"><ArrowRight className="size-4 ltr:rotate-180" />{token.symbol} · {t("slPublicCampaigns")}</Link>
            <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
              <span className="rounded-full border border-primary/60 px-3 py-1 text-sm font-semibold text-primary">{t(`slPub_${st}` as DictKey)}</span>
              {c.starts_at && <span className="flex items-center gap-1 text-sm text-muted-foreground"><CalendarClock className="size-4" />{formatDate(c.starts_at, lang)}{c.ends_at && ` — ${formatDate(c.ends_at, lang)}`}</span>}
            </div>
            <h1 className="text-gold-gradient text-4xl font-black md:text-5xl">{text(c.title_fa, c.title_en)}</h1>
            {(c.summary_fa || c.summary_en) && <p className="text-lg text-muted-foreground">{text(c.summary_fa, c.summary_en)}</p>}
            <div className="flex justify-center md:justify-start">
              {imageSrc ? <img src={imageSrc} alt="" className="max-h-64 rounded-2xl object-contain" /> : <TokenImage token={token} featured={false} className="w-40 drop-shadow-2xl md:w-56" adminPreview={!!data.preview} />}
            </div>
            {(c.description_fa || c.description_en) && <p className="whitespace-pre-line text-start leading-8 text-muted-foreground">{text(c.description_fa, c.description_en)}</p>}
          </div>
          <div className="space-y-4">
            {phase && (
              <div className="glass space-y-1 rounded-2xl border border-border p-5">
                <p className="text-xs text-muted-foreground">{t("slCurrentPhase")}</p>
                <p className="text-lg font-bold">#{phase.phase_no} · {text(phase.name_fa, phase.name_en)} <span className="text-sm font-normal text-muted-foreground">({t(`slPub_${displayStatus(phase.status, phase.starts_at, phase.ends_at)}` as DictKey)})</span></p>
                <p dir="ltr" className="text-2xl font-black text-primary">{phase.price_per_token != null ? `${formatAmount(phase.price_per_token, lang, 18)} ${c.price_currency}` : t("slPriceNotSet")}</p>
                <p className="text-xs text-muted-foreground">{t("slPerToken")} {token.symbol}</p>
              </div>
            )}
            <PurchasePanel data={data} phase={phase} />
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4">
        <section className={sec}>
          <H id="timeline">{t("slTimeline")}</H>
          {phases.length === 0 ? <p className="mt-4 text-muted-foreground">{t("slNoPublicPhases")}</p> : (
            <ol className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {phases.map((p) => {
                const alloc = Number(p.allocation ?? 0), sold = Number(p.sold ?? 0);
                return (
                  <li key={p.id} className={`glass space-y-2 rounded-2xl border p-5 ${phase?.id === p.id ? "border-primary/70" : "border-border"}`}>
                    <div className="flex items-center justify-between gap-2"><b>#{p.phase_no} · {text(p.name_fa, p.name_en)}</b><span className="text-xs text-primary">{t(`slPub_${displayStatus(p.status, p.starts_at, p.ends_at)}` as DictKey)}</span></div>
                    {(p.description_fa || p.description_en) && <p className="text-sm text-muted-foreground">{text(p.description_fa, p.description_en)}</p>}
                    <p className="text-sm">{t("slPricePerToken")}: <b dir="ltr">{p.price_per_token != null ? `${formatAmount(p.price_per_token, lang, 18)} ${c.price_currency}` : t("slPriceNotSet")}</b></p>
                    <p className="text-sm">{t("slAllocation")}: <b dir="ltr">{p.allocation != null ? `${formatAmount(p.allocation, lang)} ${token.symbol}` : t("slNotConfigured")}</b></p>
                    <p className="text-xs text-muted-foreground">{p.starts_at ? formatDate(p.starts_at, lang) : t("slTba")}{p.ends_at && ` — ${formatDate(p.ends_at, lang)}`}</p>
                    {alloc > 0 && <><Progress value={Math.min(100, (sold / alloc) * 100)} aria-label={t("slVerifiedSold")} /><p className="text-xs text-muted-foreground" dir="ltr">{t("slVerifiedSold")}: {formatAmount(sold, lang)} / {formatAmount(alloc, lang)}</p></>}
                    {p.vesting && <p className="text-xs text-muted-foreground">{t("slVestingSchedule")}: {text(p.vesting.name_fa, p.vesting.name_en)} — {t("slVestingSummary").replace("{tge}", String(p.vesting.tge_percent)).replace("{cliff}", String(p.vesting.cliff_days)).replace("{vest}", String(p.vesting.vesting_days)).replace("{int}", String(p.vesting.interval_days))}</p>}
                  </li>
                );
              })}
            </ol>
          )}
        </section>
        <section className={sec}>
          <H>{t("slAllocationProgress")}</H>
          <div className="glass mt-6 space-y-2 rounded-2xl border border-border p-5">
            <p className="text-sm">{t("slCampaignAllocation")}: <b dir="ltr">{c.total_allocation != null ? `${formatAmount(c.total_allocation, lang)} ${token.symbol}` : totalAlloc > 0 ? `${formatAmount(totalAlloc, lang)} ${token.symbol}` : t("slNotConfigured")}</b></p>
            {totalAlloc > 0 && <><Progress value={Math.min(100, (totalSold / totalAlloc) * 100)} aria-label={t("slVerifiedSold")} /><p className="text-xs text-muted-foreground" dir="ltr">{t("slVerifiedSold")}: {formatAmount(totalSold, lang)} / {formatAmount(totalAlloc, lang)} {token.symbol}</p></>}
            <p className="text-xs text-muted-foreground">{t("slProgressNote")}</p>
          </div>
        </section>
        <section className={sec}>
          <H>{t("slPaymentOptions")}</H>
          {phase?.methods.length ? (
            <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {phase.methods.map((m) => <li key={m.id} className="glass flex items-center gap-3 rounded-xl border border-border p-4 text-sm"><Wallet className="size-5 text-primary" /><span>{lang === "fa" ? m.name_fa : m.name_en}</span>{m.network && <span dir="ltr" className="ms-auto text-xs text-muted-foreground">{m.network}</span>}</li>)}
            </ul>
          ) : <p className="mt-4 text-muted-foreground">{t("slNoPaymentOptions")}</p>}
        </section>
        <section className={sec}>
          <H>{t("slEligibility")}</H>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="glass space-y-2 rounded-2xl border border-border p-5 text-sm">
              <p className="flex items-center gap-2 font-semibold"><ShieldCheck className="size-5 text-primary" />{t("slKycRequirement")}</p>
              <p className="text-muted-foreground">{c.kyc_required || kycLevel > 0 ? t("slKycLevelNeeded").replace("{n}", String(kycLevel)) : t("slKycNotRequired")}</p>
              <Link to="/account" className="text-primary underline">{t("slGoKyc")}</Link>
            </div>
            <div className="glass space-y-2 rounded-2xl border border-border p-5 text-sm">
              <p className="flex items-center gap-2 font-semibold"><Globe2 className="size-5 text-primary" />{t("slPermittedCountries")}</p>
              {data.countries.length ? <p className="text-muted-foreground">{data.countries.map((cc) => countryName(cc, lang)).join(lang === "fa" ? "، " : ", ")}</p> : <p className="text-muted-foreground">{t("slNoCountriesPublic")}</p>}
              <p className="text-xs text-muted-foreground">{t("slCountryLegalNote")}</p>
            </div>
          </div>
          {(c.eligibility_fa || c.eligibility_en || phase?.eligibility_en || phase?.eligibility_fa) && (
            <div className="mt-4 space-y-2 whitespace-pre-line text-sm leading-7 text-muted-foreground">
              {(c.eligibility_fa || c.eligibility_en) && <p>{text(c.eligibility_fa, c.eligibility_en)}</p>}
              {(phase?.eligibility_fa || phase?.eligibility_en) && <p>{text(phase?.eligibility_fa, phase?.eligibility_en)}</p>}
            </div>
          )}
        </section>
        <section className={sec}><H>{t("psTokenInfo")}</H><div className="mt-6"><TokenFactsCard token={token} presale={t(`slPub_${st}` as DictKey)} /></div></section>
        <section className={sec}>
          <H>{t("slTermsDisclosures")}</H>
          <div className="mt-6 space-y-4 text-sm leading-7">
            {(c.terms_fa || c.terms_en) ? <div><p className="flex items-center gap-2 font-semibold"><Landmark className="size-4 text-primary" />{t("slF_terms")}</p><p className="whitespace-pre-line text-muted-foreground">{text(c.terms_fa, c.terms_en)}</p></div> : <p className="text-muted-foreground">{t("slNoTerms")}</p>}
            {(c.disclosure_fa || c.disclosure_en) && <div><p className="flex items-center gap-2 font-semibold"><ShieldAlert className="size-4 text-primary" />{t("slF_disclosure")}</p><p className="whitespace-pre-line text-muted-foreground">{text(c.disclosure_fa, c.disclosure_en)}</p></div>}
            <p className="flex gap-2 text-muted-foreground"><ShieldAlert className="mt-1 size-4 shrink-0 text-primary" />{t("slStandardRisk")} <Link to="/ecosystem/$page" params={{ page: "risk" }} className="text-primary underline">{t("ecoRisk")}</Link></p>
          </div>
        </section>
        {data.faqs.length > 0 && (
          <section className="py-10 md:py-12">
            <H>{t("psFaqTitle")}</H>
            <Accordion type="single" collapsible className="mt-4">
              {data.faqs.map((f) => <AccordionItem key={f.id} value={f.id}><AccordionTrigger className="text-start">{text(f.question_fa, f.question_en)}</AccordionTrigger><AccordionContent className="whitespace-pre-line leading-7 text-muted-foreground">{text(f.answer_fa, f.answer_en)}</AccordionContent></AccordionItem>)}
            </Accordion>
          </section>
        )}
      </div>
    </main>
  );
}
