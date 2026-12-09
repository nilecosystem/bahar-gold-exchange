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
    // Reference rates are refreshed by a scheduled job; visitors only listen for changes.
    const ch = supabase
      .channel(`prices-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "market" }, () => qc.invalidateQueries({ queryKey: ["prices"] }))
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => qc.invalidateQueries({ queryKey: ["prices"] }))
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [qc]);
  return useQuery(pricesQuery);
}

/** sku → official USD price, for showing dollar prices beside toman. */
export const usdPricesQuery = queryOptions({
  queryKey: ["usd-prices"],
  queryFn: async () => Object.fromEntries(((await supabase.from("products").select("sku, price_usd").not("price_usd", "is", null)).data ?? []).map((r) => [r.sku, Number(r.price_usd)])) as Record<string, number>,
});
export const useUsdPrices = () => useQuery(usdPricesQuery).data ?? {};
