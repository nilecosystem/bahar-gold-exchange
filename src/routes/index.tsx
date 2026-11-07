import { createFileRoute, Link } from "@tanstack/react-router";
import { Megaphone, Globe2, ArrowLeft } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { formatMoney, useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { categoriesQuery, useLivePrices } from "@/lib/prices";
import heroImg from "@/assets/hero-vault.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "نیلی استور | Nili Store" },
      { name: "description", content: "اولین فروشگاه با قابلیت عرضه جنس‌های خارجی در ایران و ارائه محصولات ایرانی به اقصی نقاط دنیا." },
      { property: "og:title", content: "نیلی استور | Nili Store" },
      { property: "og:description", content: "عرضه جنس‌های خارجی در ایران و محصولات ایرانی به سراسر دنیا." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StoreHome,
});

function StoreHome() {
  const { t, lang } = useI18n();
  const { data: cats } = useQuery(categoriesQuery);
  const { data: products } = useLivePrices();
  const { data: ann } = useQuery({
    queryKey: ["announcement"],
    queryFn: async () => (await supabase.from("market").select("announcement_fa, announcement_en").eq("id", 1).single()).data,
    refetchInterval: 60_000,
  });
  const notice = lang === "fa" ? ann?.announcement_fa : ann?.announcement_en || ann?.announcement_fa;

  return (
    <main>
      <section className="relative isolate overflow-hidden border-b border-border">
        <img src={heroImg} alt="" width={1920} height={912} className="absolute inset-0 -z-20 size-full object-cover object-left" />
        <div className="absolute inset-0 -z-10 bg-hero-overlay" />
        <div className="mx-auto max-w-6xl px-4 py-14 text-center md:py-24">
          <Globe2 className="mx-auto mb-3 size-8 text-primary" />
          <h1 className="text-gold-gradient text-4xl font-extrabold md:text-6xl">{t("storeTitle")}</h1>
          <p className="mx-auto mt-4 max-w-2xl leading-8 text-muted-foreground">{t("storeSub")}</p>
          <Button className="mt-6" asChild><Link to="/gold">{t("navGold")}</Link></Button>
        </div>
      </section>

      {notice && (
        <section className="mx-auto max-w-6xl px-4 pt-8">
          <div role="status" className="flex gap-3 rounded-xl border border-primary/40 bg-card/85 p-4 shadow-gold backdrop-blur">
            <Megaphone className="mt-0.5 size-5 shrink-0 text-primary" />
            <div><p className="font-bold text-primary">{t("announcement")}</p><p className="mt-1 whitespace-pre-line text-sm leading-7">{notice}</p></div>
          </div>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="mb-5 text-xl font-bold">{t("storeCats")}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(cats ?? []).map((c) => (
            <Link key={c.id} to="/shop" className="group overflow-hidden rounded-xl border border-border bg-card transition hover:border-primary/60">
              {c.image_url && <img src={c.image_url} alt={lang === "fa" ? c.name_fa : c.name_en} className="aspect-[16/10] w-full object-cover" loading="lazy" />}
              <div className="p-4">
                <h3 className="font-bold text-primary">{lang === "fa" ? c.name_fa : c.name_en}</h3>
                {(lang === "fa" ? c.description_fa : c.description_en) && (
                  <p className="mt-2 line-clamp-3 text-sm leading-7 text-muted-foreground">{lang === "fa" ? c.description_fa : c.description_en}</p>
                )}
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
