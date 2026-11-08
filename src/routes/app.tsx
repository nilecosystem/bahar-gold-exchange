import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, Boxes, Bot, Headset, ReceiptText, Sparkles, BadgeCheck } from "lucide-react";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { InstallApp } from "@/components/InstallApp";
import { storePageHead } from "@/lib/page-head";
import { useI18n, type DictKey } from "@/lib/i18n";

export const Route = createFileRoute("/app")({
  head: () => storePageHead("برنامهٔ موبایل NUshop", "معرفی برنامهٔ NUshop و راهنمای نصب آن روی صفحهٔ اصلی گوشی اندروید، آیفون و کامپیوتر."),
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

function StepList({ keys }: { keys: DictKey[] }) {
  const { t } = useI18n();
  return (
    <ol className="space-y-3">
      {keys.map((k, i) => (
        <li key={k} className="flex items-start gap-3">
          <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-primary/15 text-xs font-bold text-primary">{i + 1}</span>
          <span className="text-sm leading-6 text-muted-foreground">{t(k)}</span>
        </li>
      ))}
    </ol>
  );
}

function PhoneMock() {
  return (
    <div className="mx-auto w-[210px] rounded-[2.2rem] border border-border bg-background/80 p-3 shadow-gold">
      <div className="rounded-[1.6rem] border border-border/60 bg-card/90 p-4">
        <div className="mb-4 h-1 w-10 rounded-full bg-border mx-auto" />
        <div className="grid grid-cols-3 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-square rounded-xl bg-muted/70" />
          ))}
          <div className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl bg-background">
            <img src="/icon-192.png" alt="NUshop" className="size-10 rounded-xl" />
            <span className="text-[9px] font-bold text-foreground">NUshop</span>
          </div>
        </div>
        <p className="mt-4 text-center text-[10px] text-muted-foreground">NUshop · صفحهٔ اصلی</p>
      </div>
    </div>
  );
}

function AppPage() {
  const { t, lang } = useI18n();
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <section className="grid items-center gap-8 md:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="mb-2 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            <Sparkles className="size-3.5" />
            {t("appKicker")}
          </p>
          <h1 className="text-3xl font-extrabold leading-tight text-primary md:text-4xl">{t("appTitle")}</h1>
          <p className="mt-3 max-w-xl text-sm leading-7 text-muted-foreground">{t("appLead")}</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <InstallApp />
            <Button asChild variant="gold" size="sm">
              <Link to="/shop">{t("appOpenShop")}</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/assistant">{t("appAssist")}</Link>
            </Button>
          </div>
        </div>
        <PhoneMock />
      </section>

      <section className="mt-12">
        <h2 className="mb-4 text-xl font-bold text-primary">{t("appFeatTitle")}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-xl border border-border bg-card/90 p-4">
              <f.icon className="mb-2 size-5 text-primary" />
              <h3 className="mb-1 text-sm font-semibold">{t(f.title)}</h3>
              <p className="text-xs leading-6 text-muted-foreground">{t(f.desc)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12 rounded-2xl border border-border bg-card/80 p-5">
        <h2 className="text-xl font-bold text-primary">{t("appInstallTitle")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("appInstallSub")}</p>
        <Tabs defaultValue="android" className="mt-5">
          <TabsList>
            <TabsTrigger value="android">{t("appTabAndroid")}</TabsTrigger>
            <TabsTrigger value="ios">{t("appTabIos")}</TabsTrigger>
            <TabsTrigger value="desktop">{t("appTabDesktop")}</TabsTrigger>
          </TabsList>
          <TabsContent value="android" className="mt-4 rounded-xl border border-border bg-background/60 p-4">
            <StepList keys={STEPS.android} />
          </TabsContent>
          <TabsContent value="ios" className="mt-4 rounded-xl border border-border bg-background/60 p-4">
            <StepList keys={STEPS.ios} />
          </TabsContent>
          <TabsContent value="desktop" className="mt-4 rounded-xl border border-border bg-background/60 p-4">
            <StepList keys={STEPS.desktop} />
          </TabsContent>
        </Tabs>
        <div className="mt-5 border-t border-border pt-4">
          <h3 className="mb-2 text-sm font-semibold">{t("appNoteTitle")}</h3>
          <ul className="list-disc space-y-1 ps-5 text-xs leading-6 text-muted-foreground">
            {NOTES.map((k) => (
              <li key={k}>{t(k)}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="mb-3 text-xl font-bold text-primary">{t("appFaqTitle")}</h2>
        <Accordion type="single" collapsible className="rounded-xl border border-border bg-card/90 px-4">
          {FAQS.map((f) => (
            <AccordionItem key={f.q} value={f.q}>
              <AccordionTrigger className="text-sm">{t(f.q)}</AccordionTrigger>
              <AccordionContent className="text-xs leading-6 text-muted-foreground">{t(f.a)}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      <section className="mt-12 rounded-2xl border border-primary/25 bg-primary/5 p-6 text-center">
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
