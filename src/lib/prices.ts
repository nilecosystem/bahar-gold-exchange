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

/** Live prices: refetch every 30s and instantly when admin changes the market or stock. */
export function useLivePrices() {
  const qc = useQueryClient();
  useEffect(() => {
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

export const BRANCHES = [
  { id: "tehran-vanak", fa: "تهران – ونک", en: "Tehran – Vanak" },
  { id: "tehran-bazaar", fa: "تهران – بازار", en: "Tehran – Bazaar" },
  { id: "isfahan", fa: "اصفهان – چهارباغ", en: "Isfahan – Chaharbagh" },
  { id: "mashhad", fa: "مشهد – احمدآباد", en: "Mashhad – Ahmadabad" },
];
