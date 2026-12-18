import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { storePageHead } from "@/lib/page-head";
import { useI18n } from "@/lib/i18n";
import { pick } from "@/lib/landing";
import { Button } from "@/components/ui/button";
import { CommercePrice, Consultation } from "@/components/CommercePrice";
import { useLivePrices } from "@/lib/prices";
import { DELIVERY, VALIDITY, type DeliveryMethod, type Validity } from "@/lib/digital-terms";
import { isRedeemGuide } from "@/lib/ecosystem";

const productQuery = (sku: string) => queryOptions({ queryKey: ["product-detail", sku], queryFn: async () => {
  const { data, error } = await supabase.from("products").select("*").eq("sku", sku).eq("active", true).maybeSingle();
  if (error) throw error; if (!data) throw notFound(); return data;
} });
export const Route = createFileRoute("/products/$sku")({
  staticData: { sitemap: true },
  loader: ({ context, params }) => context.queryClient.ensureQueryData(productQuery(params.sku)),
  head: ({ loaderData }) => {
    if (!loaderData) return { ...storePageHead("Product unavailable", "This product is unavailable."), meta: [...storePageHead("Product unavailable", "This product is unavailable.").meta, { name: "robots", content: "noindex" }] };
    const head = storePageHead(loaderData.name_en, loaderData.description_en || `${loaderData.name_en}: product details, delivery, validity and purchase options.`);
    return { ...head, meta: [...head.meta, ...(/^https:\/\//.test(loaderData.image_url ?? "") ? [{ property: "og:image", content: loaderData.image_url! }, { name: "twitter:image", content: loaderData.image_url! }] : [])] };
  },
  component: ProductPage,
  errorComponent: () => <ProductUnavailable />,
  notFoundComponent: () => <ProductUnavailable />,
});
function ProductUnavailable() { const { t } = useI18n(); return <main className="mx-auto max-w-4xl px-4 py-12"><h1>{t("productMissing")}</h1><Link to="/shop" className="text-primary underline">{t("navShop")}</Link></main>; }
function ProductPage() {
  const { sku } = Route.useParams();
  const { data: product } = useSuspenseQuery(productQuery(sku));
  const { t, lang } = useI18n();
  const { data: prices = [] } = useLivePrices();
  const price = prices.find((p) => p.sku === sku);
  const facts = [
    [t("validity"), VALIDITY[product.validity as Validity]?.[lang] ?? product.validity],
    [t("deliveryMethod"), DELIVERY[product.delivery_method as DeliveryMethod]?.[lang] ?? product.delivery_method],
    [t("restrictions"), pick(lang, product.restrictions_fa, product.restrictions_en)],
    [t("refundTerms"), pick(lang, product.refund_fa, product.refund_en)],
  ];
  return <main className="mx-auto max-w-5xl px-4 py-10"><Link to="/shop" className="text-sm text-primary underline">{t("navShop")}</Link>
    <div className="mt-6 grid gap-8 md:grid-cols-2">{product.image_url && <img src={product.image_url} alt={pick(lang, product.name_fa, product.name_en)} width={640} height={640} fetchPriority="high" className="aspect-square w-full rounded-2xl border border-border object-contain" />}
      <div><h1 className="text-3xl font-bold">{pick(lang, product.name_fa, product.name_en)}</h1><div className="mt-4"><CommercePrice usd={product.price_usd ?? undefined} toman={price ? Number(price.buy_price) : undefined} /></div>
      <h2 className="mt-6 text-lg font-bold">{t("productDescription")}</h2><p className="mt-2 whitespace-pre-line leading-8 text-muted-foreground">{pick(lang, product.description_fa, product.description_en) || t("tkNotConfigured")}</p>
      <dl className="mt-6 space-y-4">{facts.map(([label, value]) => <div key={label}><dt className="text-sm text-muted-foreground">{label}</dt><dd className="whitespace-pre-line leading-7">{value || t("tkNotConfigured")}</dd></div>)}</dl>
      {isRedeemGuide(product.redeem_guide) && <Link className="mt-4 block text-primary underline" to="/ecosystem/$page" params={{ page: product.redeem_guide }}>{t("redeemGuidesTitle")}</Link>}
      <div className="mt-6 flex flex-wrap gap-3"><Button variant="gold" disabled={!price || product.stock <= 0 || !price.sales_open} asChild={!!price && product.stock > 0 && price.sales_open}>{price && product.stock > 0 && price.sales_open ? <Link to="/buy/$sku" params={{ sku }} search={{ qty: 1 }}>{t("buyAndPay")}</Link> : t("outOfStock")}</Button><Consultation /></div>
      </div></div></main>;
}
