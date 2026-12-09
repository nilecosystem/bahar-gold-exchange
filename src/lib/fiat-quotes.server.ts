/** Refreshes EUR/GBP/AED per-USD reference quotes when missing or older than 6 hours. Called only by the scheduled price job. */
export async function refreshFiatQuotes() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: stored } = await supabaseAdmin.from("currency_quotes").select("symbol,quoted_at");
  const fiat = (stored ?? []).filter((q) => ["EUR", "GBP", "AED"].includes(q.symbol));
  if (fiat.length === 3 && !fiat.some((q) => Date.now() - Date.parse(q.quoted_at) > 6 * 3600000)) return;
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`FX source [${res.status}]: ${await res.text()}`);
    const body = (await res.json()) as { result: string; time_last_update_unix: number; rates: Record<string, number> };
    if (body.result !== "success" || !Number.isFinite(body.time_last_update_unix)) throw new Error("Invalid FX response");
    const rows = ["EUR", "GBP", "AED"].map((symbol) => ({ symbol, units_per_usd: body.rates[symbol] ?? 0, source: "ExchangeRate-API USD reference", quoted_at: new Date(body.time_last_update_unix * 1000).toISOString() }));
    if (rows.some((q) => !Number.isFinite(q.units_per_usd) || q.units_per_usd <= 0)) throw new Error("Missing FX quote");
    const { error } = await supabaseAdmin.from("currency_quotes").upsert(rows);
    if (error) throw error;
  } catch (e) {
    console.error("Display quote refresh failed", e);
  }
}
