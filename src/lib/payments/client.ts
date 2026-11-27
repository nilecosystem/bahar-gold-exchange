/** Browser-side payment queries. All writes go through RPCs / server functions that enforce the rules. */
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { PaymentStatus, NetworkFamily } from "./rules";

export type CheckoutMethod = {
  id: string; kind: string; adapter: string; region: string; name_en: string; name_fa: string;
  description_en: string | null; description_fa: string | null; instructions_en: string | null; instructions_fa: string | null;
  asset: string | null; network: string | null; min_kyc_level: number;
  min_amount_usd: number | null; max_amount_usd: number | null; fee_percent: number; fee_fixed_usd: number; is_live: boolean; sort: number;
};

export const checkoutMethodsQuery = (sku: string) => queryOptions({
  queryKey: ["checkout-methods", sku],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("checkout_methods", { _sku: sku });
    if (error) throw error;
    return (data ?? []) as CheckoutMethod[];
  },
});

export type PaymentRow = {
  id: string; reference: string; order_id: string; method_id: string; adapter: string; mode: string; status: PaymentStatus;
  amount_usd: number; fee_usd: number; total_usd: number; currency: string; amount_due: number; quote_rate_usd: number | null;
  asset: string | null; network: string | null; pay_to_address: string | null; contract_address: string | null;
  txid: string | null; pay_to_details: string | null; receipt_path: string | null; receipt_reference: string | null; expires_at: string | null; completed_at: string | null; failure_reason: string | null; created_at: string;
};

export const orderPaymentsQuery = (orderId: string) => queryOptions({
  queryKey: ["order-payments", orderId],
  queryFn: async () => {
    const { data, error } = await supabase.from("payments")
      .select("id,reference,order_id,method_id,adapter,mode,status,amount_usd,fee_usd,total_usd,currency,amount_due,quote_rate_usd,asset,network,pay_to_address,contract_address,txid,pay_to_details,receipt_path,receipt_reference,expires_at,completed_at,failure_reason,created_at")
      .eq("order_id", orderId).order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as PaymentRow[];
  },
});

export type NetworkRow = { id: string; name: string; family: NetworkFamily; explorer_tx_url: string | null; min_confirmations: number; enabled: boolean; sort: number };
export const networksQuery = queryOptions({
  queryKey: ["crypto-networks"],
  queryFn: async () => ((await supabase.from("crypto_networks").select("*").order("sort")).data ?? []) as NetworkRow[],
});

/** Stable per-attempt key so a double click or retry never creates a second payment. */
export const newPaymentKey = () => (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9_-]/g, "");
