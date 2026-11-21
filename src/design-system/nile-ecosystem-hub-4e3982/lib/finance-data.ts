import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/design-system/nile-ecosystem-hub-4e3982/integrations/supabase/client";
import type { Database } from "@/design-system/nile-ecosystem-hub-4e3982/integrations/supabase/types";

export type Asset = Database["public"]["Tables"]["assets"]["Row"];
export type Network = Database["public"]["Tables"]["networks"]["Row"];
export type Plan = Database["public"]["Tables"]["investment_plans"]["Row"];
export type Position = Database["public"]["Tables"]["investment_positions"]["Row"];
export type Deposit = Database["public"]["Tables"]["deposits"]["Row"];
export type Withdrawal = Database["public"]["Tables"]["withdrawals"]["Row"];
export type LedgerEntry = Database["public"]["Tables"]["ledger_entries"]["Row"];

export interface AssetIndex {
  assets: Asset[];
  byId: Record<string, Asset>;
  networks: Record<string, Network>;
  label: (assetId: string | null | undefined) => string;
  symbol: (assetId: string | null | undefined) => string;
  network: (assetId: string | null | undefined) => Network | undefined;
}

// Asset registry + networks, shared by the customer and admin finance screens.
export function useAssetIndex() {
  return useQuery({
    queryKey: ["asset-index"],
    staleTime: 60_000,
    queryFn: async (): Promise<AssetIndex> => {
      const [a, n] = await Promise.all([
        supabase.from("assets").select("*").order("symbol"),
        supabase.from("networks").select("*").order("sort_order"),
      ]);
      if (a.error) throw a.error;
      if (n.error) throw n.error;
      const byId = Object.fromEntries(a.data.map((x) => [x.id, x]));
      const networks = Object.fromEntries(n.data.map((x) => [x.code, x]));
      const network = (id: string | null | undefined) => {
        const as = id ? byId[id] : undefined;
        return as?.network_code ? networks[as.network_code] : undefined;
      };
      return {
        assets: a.data,
        byId,
        networks,
        network,
        symbol: (id) => (id && byId[id]?.symbol) || "—",
        label: (id) => {
          const as = id ? byId[id] : undefined;
          if (!as) return "—";
          const net = as.network_code ? networks[as.network_code]?.name ?? as.network_code : "network TBC";
          return `${as.symbol} · ${net}`;
        },
      };
    },
  });
}

export function rpcError(e: unknown): string {
  if (e && typeof e === "object" && "message" in e) return String((e as { message: string }).message);
  return "Something went wrong";
}
