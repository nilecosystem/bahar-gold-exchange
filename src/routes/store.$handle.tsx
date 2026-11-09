import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PRODUCT_BY_HANDLE_QUERY, storefrontApiRequest } from "@/lib/shopify";
import { useI18n } from "@/lib/i18n";
import { useCartStore } from "@/stores/cartStore";

export const Route = createFileRoute("/store/$handle")({
  component: ProductPage,
  head: ({ params }) => ({
    meta: [
      { title: `${params.handle} — NilUSDT(NUshop)` },
      { property: "og:type", content: "product" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

type Variant = {
  id: string;
  title: string;
  price: { amount: string; currencyCode: string };
  availableForSale: boolean;
  selectedOptions: Array<{ name: string; value: string }>;
};

function ProductPage() {
  const { handle } = Route.useParams();
  const { t } = useI18n();
  const addItem = useCartStore((s) => s.addItem);
  const cartLoading = useCartStore((s) => s.isLoading);
  const [variantId, setVariantId] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["shopify-product", handle],
    queryFn: async () => {
      const res = await storefrontApiRequest(PRODUCT_BY_HANDLE_QUERY, { handle });
      return res?.data?.product ?? null;
    },
  });

  if (isLoading)
    return (
      <main className="flex justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </main>
    );
  if (error || !data)
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-muted-foreground">{t("storeError")}</p>
        <Button asChild variant="outline" className="mt-4">
          <Link to="/store">{t("storeBack")}</Link>
        </Button>
      </main>
    );

  const variants = (data.variants.edges.map((e: { node: Variant }) => e.node) ?? []) as Variant[];
  const selected = variants.find((v) => v.id === variantId) ?? variants[0];
  const images = data.images.edges as Array<{ node: { url: string; altText: string | null } }>;

  const handleAdd = async () => {
    if (!selected) return;
    await addItem({
      product: { node: data },
      variantId: selected.id,
      variantTitle: selected.title,
      price: selected.price,
      quantity: 1,
      selectedOptions: selected.selectedOptions || [],
    });
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <Link to="/store" className="text-sm text-muted-foreground hover:text-foreground">
        ← {t("storeBack")}
      </Link>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <div className="overflow-hidden rounded-xl border border-border bg-secondary/20">
          {images[0] && <img src={images[0].node.url} alt={images[0].node.altText ?? data.title} className="h-full w-full object-cover" />}
        </div>
        <div>
          <h1 className="text-2xl font-bold">{data.title}</h1>
          <p className="mt-2 text-xl font-bold text-primary" dir="ltr">
            {selected?.price.currencyCode} {selected ? parseFloat(selected.price.amount).toFixed(2) : ""}
          </p>
          {variants.length > 1 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {variants.map((v) => (
                <Button key={v.id} size="sm" variant={selected?.id === v.id ? "default" : "outline"} onClick={() => setVariantId(v.id)}>
                  {v.title}
                </Button>
              ))}
            </div>
          )}
          <Button className="mt-6 w-full" size="lg" onClick={handleAdd} disabled={cartLoading || !selected?.availableForSale}>
            {cartLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : selected?.availableForSale ? t("cartAdd") : t("storeSoldOut")}
          </Button>
          {data.description && <p className="mt-6 whitespace-pre-line text-sm leading-7 text-muted-foreground">{data.description}</p>}
        </div>
      </div>
    </main>
  );
}
