import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { STOREFRONT_QUERY, storefrontApiRequest, type ShopifyProduct } from "@/lib/shopify";
import { useI18n } from "@/lib/i18n";
import { useCartStore } from "@/stores/cartStore";

export const Route = createFileRoute("/store")({
  component: StorePage,
  head: () => ({
    meta: [
      { title: "فروشگاه شاپیفای — NilUSDT(NUshop)" },
      { name: "description", content: "خرید محصولات با تسویهٔ امن شاپیفای — Shopify-powered storefront of NilUSDT(NUshop)." },
      { property: "og:title", content: "فروشگاه شاپیفای — NilUSDT(NUshop)" },
      { property: "og:description", content: "Shopify-powered storefront of NilUSDT(NUshop)." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

function StorePage() {
  const { t } = useI18n();
  const { data, isLoading, error } = useQuery({
    queryKey: ["shopify-products"],
    queryFn: async () => {
      const res = await storefrontApiRequest(STOREFRONT_QUERY, { first: 24 });
      return (res?.data?.products?.edges ?? []) as ShopifyProduct[];
    },
  });

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-1 text-2xl font-bold text-primary">{t("shopifyTitle")}</h1>
      <p className="mb-6 text-sm text-muted-foreground">{t("shopifySub")}</p>
      {isLoading && (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}
      {error && <p className="py-8 text-center text-destructive">{t("storeError")}</p>}
      {data && data.length === 0 && <p className="py-16 text-center text-muted-foreground">{t("storeEmpty")}</p>}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {data?.map((p) => <ProductCard key={p.node.id} product={p} />)}
      </div>
    </main>
  );
}

function ProductCard({ product }: { product: ShopifyProduct }) {
  const { t } = useI18n();
  const addItem = useCartStore((s) => s.addItem);
  const isLoading = useCartStore((s) => s.isLoading);
  const node = product.node;
  const variant = node.variants.edges[0]?.node;
  const img = node.images.edges[0]?.node;

  const handleAdd = async () => {
    if (!variant) return;
    await addItem({
      product,
      variantId: variant.id,
      variantTitle: variant.title,
      price: variant.price,
      quantity: 1,
      selectedOptions: variant.selectedOptions || [],
    });
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-card">
      <Link to="/store/$handle" params={{ handle: node.handle }} className="block">
        <div className="aspect-square bg-secondary/20">
          {img && <img src={img.url} alt={img.altText ?? node.title} className="h-full w-full object-cover" loading="lazy" />}
        </div>
        <div className="p-3">
          <h3 className="truncate font-semibold">{node.title}</h3>
          <p className="mt-1 text-sm font-bold text-primary" dir="ltr">
            {node.priceRange.minVariantPrice.currencyCode} {parseFloat(node.priceRange.minVariantPrice.amount).toFixed(2)}
          </p>
        </div>
      </Link>
      <div className="mt-auto p-3 pt-0">
        <Button className="w-full" size="sm" onClick={handleAdd} disabled={isLoading || !variant?.availableForSale}>
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : variant?.availableForSale ? t("cartAdd") : t("storeSoldOut")}
        </Button>
      </div>
    </div>
  );
}
