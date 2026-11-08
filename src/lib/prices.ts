import { useEffect } from "react";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const pricesQuery = queryOptions({
  queryKey: ["prices"],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("current_prices");
    if (error) throw error;
    return data ?? [];
  },
  refetchInterval: 30_000,
});

export const categoriesQuery = queryOptions({
  queryKey: ["categories"],
  queryFn: async () => (await supabase.from("categories").select("*").eq("active", true).order("sort")).data ?? [],
});

/** Live prices: refetch every 30s and instantly when admin changes the market or stock. */
export function useLivePrices() {
  const qc = useQueryClient();
  useEffect(() => {
    // ask the server to pull fresh reference rates (it throttles itself)
    const ping = () => fetch("/api/public/refresh-prices", { method: "POST" }).catch(() => {});
    ping();
    const id = window.setInterval(ping, 5 * 60 * 1000);
    const ch = supabase
      .channel(`prices-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "market" }, () => qc.invalidateQueries({ queryKey: ["prices"] }))
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => qc.invalidateQueries({ queryKey: ["prices"] }))
      .subscribe();
    return () => {
      window.clearInterval(id);
      supabase.removeChannel(ch);
    };
  }, [qc]);
  return useQuery(pricesQuery);
}

export const BRANCHES = [
  { id: "tehran-vanak", fa: "تهران – ونک", en: "Tehran – Vanak" },
  { id: "tehran-bazaar", fa: "تهران – بازار", en: "Tehran – Bazaar" },
  { id: "isfahan", fa: "اصفهان – چهارباغ", en: "Isfahan – Chaharbagh" },
  { id: "mashhad", fa: "مشهد – احمدآباد", en: "Mashhad – Ahmadabad" },
];

/** Delivery-day estimate for insured post: province capital vs other cities. */
export function deliveryEstimate(
  zone: { capital_min: number; capital_max: number; other_min: number; other_max: number } | undefined,
  capital: boolean,
) {
  if (!zone) return null;
  return capital ? { min: zone.capital_min, max: zone.capital_max } : { min: zone.other_min, max: zone.other_max };
}

/** sku → official USD price, for showing dollar prices beside toman. */
export const usdPricesQuery = queryOptions({
  queryKey: ["usd-prices"],
  queryFn: async () => Object.fromEntries(((await supabase.from("products").select("sku, price_usd").not("price_usd", "is", null)).data ?? []).map((r) => [r.sku, Number(r.price_usd)])) as Record<string, number>,
});
export const useUsdPrices = () => useQuery(usdPricesQuery).data ?? {};
