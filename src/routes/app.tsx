import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, Boxes, Bot, Headset, ReceiptText, BadgeCheck, Sparkles, Download } from "lucide-react";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { KycLadder } from "@/components/KycLadder";
import { PayMethodsList } from "@/components/PayMethodsList";
import { InstallApp } from "@/components/InstallApp";
import { storePageHead } from "@/lib/page-head";
import { useI18n, type DictKey } from "@/lib/i18n";
import appLogo from "@/assets/nile-ecosystems-512.png.asset.json";
import shotHome from "@/assets/app-shots/home.png";
import shotShop from "@/assets/app-shots/shop.png";
import shotRates from "@/assets/app-shots/rates.png";

export const Route = createFileRoute("/app")({
  staticData: { sitemap: true },
  head: () => storePageHead("NILE Ecosystem Mobile App", "Install the NILE Ecosystem app on Android, iPhone or desktop and follow the home-screen setup guide."),
  component: AppPage,
});

const FEATURES: { icon: typeof Activity; title: DictKey; desc: DictKey }[] = [
  { icon: Activity, title: "appF1T", desc: "appF1D" },
  { icon: Boxes, title: "appF2T", desc: "appF2D" },
  { icon: ReceiptText, title: "appF3T", desc: "appF3D" },
  { icon: Bot, title: "appF4T", desc: "appF4D" },
  { icon: Headset, title: "appF5T", desc: "appF5D" },
  { icon: BadgeCheck, title: "appF6T", desc: "appF6D" },
];

const STEPS: Record<"android" | "ios" | "desktop", DictKey[]> = {
  android: ["appAnd1", "appAnd2", "appAnd3", "appAnd4"],
  ios: ["appIos1", "appIos2", "appIos3", "appIos4"],
  desktop: ["appDes1", "appDes2", "appDes3"],
};

const NOTES: DictKey[] = ["appN1", "appN2", "appN3", "appN4", "appN5"];
const FAQS: { q: DictKey; a: DictKey }[] = [
  { q: "appQ1", a: "appAns1" },
  { q: "appQ2", a: "appAns2" },
  { q: "appQ3", a: "appAns3" },
  { q: "appQ4", a: "appAns4" },
];

function PhoneFrame({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  return (
    <div className={`w-[190px] shrink-0 rounded-[2rem] border border-primary/30 bg-background p-2 shadow-gold ${className}`}>
      <div className="overflow-hidden rounded-[1.5rem] border border-border/60">
        <img src={src} alt={alt} loading="lazy" width={390} height={844} className="block w-full" />
      </div>
    </div>
  );
}

function Timeline({ keys }: { keys: DictKey[] }) {
  const { t } = useI18n();
  return (
    <ol className="relative space-y-5 border-s-2 border-primary/30 ps-6">
      {keys.map((k, i) => (
        <li key={k} className="relative">
          <span className="absolute -start-[35px] top-0 grid size-6 place-items-center rounded-full bg-gradient-gold text-xs font-bold text-primary-foreground shadow-gold">{i + 1}</span>
          <p className="text-sm leading-7 text-muted-foreground">{t(k)}</p>
        </li>
      ))}
    </ol>
  );
}

function AppPage() {
  const { t, lang } = useI18n();
  return (
    <main className="overflow-hidden">
      {/* Hero — centered, distinct from store pages */}
      <section className="relative border-b border-primary/20 bg-gradient-hero px-4 pb-14 pt-14 text-center">
        <div className="mx-auto max-w-2xl">
          <div className="mx-auto mb-6 grid size-24 place-items-center rounded-3xl border border-primary/40 bg-card/80 shadow-gold">
            <img src={appLogo.url} alt="Nile Ecosystems" fetchPriority="high" width={96} height={96} className="size-20 rounded-2xl" />
          </div>
          <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            <Sparkles className="size-3.5" />
            {t("appKicker")}
          </p>
          <h1 className="text-3xl font-extrabold leading-tight text-gold-gradient md:text-5xl">{t("appTitle")}</h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-muted-foreground md:text-base">{t("appLead")}</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <InstallApp />
            <Button asChild variant="gold" size="lg">
              <Link to="/shop">{t("appOpenShop")}</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Real screens strip */}
      <section className="px-4 py-12">
        <div className="mx-auto flex max-w-4xl items-end justify-center gap-4 md:gap-8">
          <PhoneFrame src={shotShop} alt="NUshop shop screen" className="hidden rotate-[4deg] sm:block" />
          <PhoneFrame src={shotHome} alt="NUshop home screen" className="z-10 w-[220px] -translate-y-3" />
          <PhoneFrame src={shotRates} alt="NUshop rates screen" className="hidden -rotate-[4deg] sm:block" />
        </div>
      </section>

      <section className="mx-auto grid max-w-4xl gap-6 px-4 pb-12 md:grid-cols-2">
        <div><h2 className="mb-3 text-lg font-bold">{t("kycLevelsTitleShort")}</h2><KycLadder /></div>
        <div><h2 className="mb-3 text-lg font-bold">{t("payMethodsShort")}</h2><PayMethodsList /></div>
      </section>

      {/* Features as compact icon chips */}
      <section className="border-y border-border bg-card/60 px-4 py-10">
        <div className="mx-auto max-w-5xl">
          <h2 className="mb-6 text-center text-xl font-bold text-primary">{t("appFeatTitle")}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="flex items-start gap-3 rounded-xl border border-border bg-background/70 p-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/15">
                  <f.icon className="size-4.5 text-primary" />
                </span>
                <span>
                  <span className="block text-sm font-semibold">{t(f.title)}</span>
                  <span className="mt-0.5 block text-xs leading-6 text-muted-foreground">{t(f.desc)}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Install guide as timeline */}
      <section className="mx-auto max-w-3xl px-4 py-12">
        <div className="mb-6 text-center">
          <h2 className="text-xl font-bold text-primary">{t("appInstallTitle")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("appInstallSub")}</p>
        </div>
        <Tabs defaultValue="android">
          <TabsList className="mx-auto flex w-fit">
            <TabsTrigger value="android">{t("appTabAndroid")}</TabsTrigger>
            <TabsTrigger value="ios">{t("appTabIos")}</TabsTrigger>
            <TabsTrigger value="desktop">{t("appTabDesktop")}</TabsTrigger>
          </TabsList>
          <TabsContent value="android" className="mt-6 rounded-2xl border border-border bg-card/80 p-6">
            <Timeline keys={STEPS.android} />
          </TabsContent>
          <TabsContent value="ios" className="mt-6 rounded-2xl border border-border bg-card/80 p-6">
            <Timeline keys={STEPS.ios} />
          </TabsContent>
          <TabsContent value="desktop" className="mt-6 rounded-2xl border border-border bg-card/80 p-6">
            <Timeline keys={STEPS.desktop} />
          </TabsContent>
        </Tabs>
        <div className="mt-6 rounded-2xl border border-border bg-card/60 p-5">
          <h3 className="mb-2 text-sm font-semibold">{t("appNoteTitle")}</h3>
          <ul className="list-disc space-y-1 ps-5 text-xs leading-6 text-muted-foreground">
            {NOTES.map((k) => (
              <li key={k}>{t(k)}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 pb-12">
        <h2 className="mb-3 text-center text-xl font-bold text-primary">{t("appFaqTitle")}</h2>
        <Accordion type="single" collapsible className="rounded-xl border border-border bg-card/90 px-4">
          {FAQS.map((f) => (
            <AccordionItem key={f.q} value={f.q}>
              <AccordionTrigger className="text-sm">{t(f.q)}</AccordionTrigger>
              <AccordionContent className="text-xs leading-6 text-muted-foreground">{t(f.a)}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {/* CTA */}
      <section className="border-t border-primary/20 bg-gradient-hero px-4 py-12 text-center">
        <Download className="mx-auto mb-3 size-6 text-primary" />
        <h2 className="text-lg font-bold text-primary">{t("appCtaT")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("appCtaD")}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <Button asChild variant="gold" size="sm">
            <Link to="/shop">{t("appOpenShop")}</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link to="/auth">{lang === "fa" ? "ثبت‌نام / ورود" : "Sign up / sign in"}</Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
