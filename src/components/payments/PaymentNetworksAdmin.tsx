import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { errorText, useI18n } from "@/lib/i18n";
import { networksQuery } from "@/lib/payments/client";
import { pmCard } from "./PaymentManagement";

const FAMILIES = ["evm", "tron", "bitcoin", "solana", "other"] as const;
const sel = "w-full rounded-md border border-input bg-background p-2 text-sm";

/** Admin-managed blockchain networks (family drives TXID checks, explorer template drives verification links). */
export function PaymentNetworksAdmin() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data: nets = [] } = useQuery(networksQuery);
  const [n, setN] = useState({ id: "", name: "", family: "evm" as (typeof FAMILIES)[number], explorer_tx_url: "", min_confirmations: 12 });
  const refresh = () => qc.invalidateQueries({ queryKey: ["crypto-networks"] });
  const patch = async (id: string, v: { name?: string; enabled?: boolean; explorer_tx_url?: string | null; min_confirmations?: number; sort?: number }) => {
    const { error } = await supabase.from("crypto_networks").update(v).eq("id", id);
    if (error) toast.error(errorText(error.message, t)); else { toast.success(t("pmSaved")); refresh(); }
  };
  const add = async () => {
    if (!/^[A-Za-z0-9_-]{2,20}$/.test(n.id) || !n.name.trim()) { toast.error(t("gwRequired")); return; }
    if (n.explorer_tx_url && !/^https:\/\/\S+\{txid\}/.test(n.explorer_tx_url)) { toast.error(t("genericError")); return; }
    const { error } = await supabase.from("crypto_networks").insert({ ...n, name: n.name.trim(), explorer_tx_url: n.explorer_tx_url || null });
    if (error) toast.error(errorText(error.message, t)); else { setN({ ...n, id: "", name: "", explorer_tx_url: "" }); refresh(); }
  };
  return (
    <div className="mt-4 space-y-4">
      <section className={`${pmCard} space-y-3`}>
        <h2 className="font-bold">{t("pmNetworks")}</h2>
        {nets.map((x) => (
          <div key={x.id} className="grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-4">
            <div className="sm:col-span-4 flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold" dir="ltr">{x.id} <Badge variant="outline">{x.family}</Badge></span>
              <label className="flex items-center gap-2 text-sm"><Switch checked={x.enabled} onCheckedChange={(v) => patch(x.id, { enabled: v })} />{t("enabled")}</label>
            </div>
            <div className="space-y-1"><Label className="text-xs">{t("pmNetworkName")}</Label><Input defaultValue={x.name} onBlur={(e) => e.target.value.trim() && e.target.value !== x.name && patch(x.id, { name: e.target.value.trim() })} /></div>
            <div className="space-y-1 sm:col-span-2"><Label className="text-xs">{t("pmExplorer")}</Label><Input dir="ltr" defaultValue={x.explorer_tx_url ?? ""} onBlur={(e) => {
              const v = e.target.value.trim();
              if (v === (x.explorer_tx_url ?? "")) return;
              if (v && !/^https:\/\/\S+\{txid\}/.test(v)) { toast.error(t("genericError")); return; }
              patch(x.id, { explorer_tx_url: v || null });
            }} /></div>
            <div className="space-y-1"><Label className="text-xs">{t("pmMinConf")}</Label><Input type="number" min={0} max={1000} defaultValue={x.min_confirmations} onBlur={(e) => { const v = Math.floor(Number(e.target.value)); if (v >= 0 && v <= 1000 && v !== x.min_confirmations) patch(x.id, { min_confirmations: v }); }} /></div>
          </div>
        ))}
      </section>
      <section className={`${pmCard} space-y-3`}>
        <h2 className="font-bold">{t("pmAddNetwork")}</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="space-y-1"><Label>ID</Label><Input dir="ltr" value={n.id} onChange={(e) => setN({ ...n, id: e.target.value })} placeholder="Arbitrum" /></div>
          <div className="space-y-1"><Label>{t("pmNetworkName")}</Label><Input value={n.name} onChange={(e) => setN({ ...n, name: e.target.value })} /></div>
          <div className="space-y-1"><Label>{t("pmFamily")}</Label><select className={sel} value={n.family} onChange={(e) => setN({ ...n, family: e.target.value as (typeof FAMILIES)[number] })}>{FAMILIES.map((f) => <option key={f} value={f}>{f}</option>)}</select></div>
          <div className="space-y-1"><Label>{t("pmMinConf")}</Label><Input type="number" min={0} max={1000} value={n.min_confirmations} onChange={(e) => setN({ ...n, min_confirmations: Math.max(0, Math.floor(Number(e.target.value))) })} /></div>
          <div className="space-y-1 sm:col-span-2"><Label>{t("pmExplorer")}</Label><Input dir="ltr" value={n.explorer_tx_url} onChange={(e) => setN({ ...n, explorer_tx_url: e.target.value })} placeholder="https://arbiscan.io/tx/{txid}" /></div>
        </div>
        <Button variant="gold" onClick={add}>{t("pmAddNetwork")}</Button>
      </section>
    </div>
  );
}

/** Assets per network: native/stable flags, token contract and decimals (payments are blocked until a token contract is set). */
export function PaymentAssetsAdmin() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data: nets = [] } = useQuery(networksQuery);
  const { data: assets = [] } = useQuery({ queryKey: ["pm-assets"], queryFn: async () => (await supabase.from("crypto_network_assets").select("*").order("network_id").order("asset")).data ?? [] });
  const [a, setA] = useState({ network_id: "", asset: "", is_native: false, is_stable_usd: false, contract_address: "", decimals: "" });
  const refresh = () => qc.invalidateQueries({ queryKey: ["pm-assets"] });
  const patch = async (id: string, v: { enabled?: boolean; contract_address?: string | null; decimals?: number | null; is_stable_usd?: boolean; is_native?: boolean }) => {
    const { error } = await supabase.from("crypto_network_assets").update(v).eq("id", id);
    if (error) toast.error(errorText(error.message, t)); else { toast.success(t("pmSaved")); refresh(); }
  };
  const del = async (id: string) => {
    if (!window.confirm(t("confirmDelete"))) return;
    const { error } = await supabase.from("crypto_network_assets").delete().eq("id", id);
    if (error) toast.error(errorText(error.message, t)); else refresh();
  };
  const add = async () => {
    const asset = a.asset.trim().toUpperCase();
    if (!a.network_id || !/^[A-Z0-9]{2,10}$/.test(asset)) { toast.error(t("gwRequired")); return; }
    if (a.contract_address && !/^[A-Za-z0-9]{20,100}$/.test(a.contract_address.trim())) { toast.error(t("genericError")); return; }
    const { error } = await supabase.from("crypto_network_assets").insert({
      network_id: a.network_id, asset, is_native: a.is_native, is_stable_usd: a.is_stable_usd,
      contract_address: a.contract_address.trim() || null, decimals: a.decimals === "" ? null : Math.floor(Number(a.decimals)),
    });
    if (error) toast.error(errorText(error.message, t)); else { setA({ ...a, asset: "", contract_address: "", decimals: "" }); refresh(); }
  };
  return (
    <div className="mt-4 space-y-4">
      <section className={`${pmCard} space-y-3`}>
        <h2 className="font-bold">{t("pmCrypto")}</h2>
        <p className="text-xs text-muted-foreground">{t("pmVerifyHelp")}</p>
        {assets.map((x) => (
          <div key={x.id} className="grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-4">
            <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-4">
              <span className="font-semibold" dir="ltr">{x.asset} · {x.network_id}</span>
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <label className="flex items-center gap-1"><Switch checked={x.is_native} onCheckedChange={(v) => patch(x.id, { is_native: v })} />{t("pmNative")}</label>
                <label className="flex items-center gap-1"><Switch checked={x.is_stable_usd} onCheckedChange={(v) => patch(x.id, { is_stable_usd: v })} />{t("pmStable")}</label>
                <label className="flex items-center gap-1"><Switch checked={x.enabled} onCheckedChange={(v) => patch(x.id, { enabled: v })} />{t("enabled")}</label>
                <button onClick={() => del(x.id)} aria-label={t("delete")}><Trash2 className="size-4 text-destructive" /></button>
              </div>
            </div>
            {!x.is_native && (
              <>
                <div className="space-y-1 sm:col-span-3"><Label className="text-xs">{t("payContract")}</Label><Input dir="ltr" defaultValue={x.contract_address ?? ""} onBlur={(e) => {
                  const v = e.target.value.trim();
                  if (v === (x.contract_address ?? "")) return;
                  if (v && !/^[A-Za-z0-9]{20,100}$/.test(v)) { toast.error(t("genericError")); return; }
                  patch(x.id, { contract_address: v || null });
                }} /></div>
                <div className="space-y-1"><Label className="text-xs">{t("pmDecimals")}</Label><Input type="number" min={0} max={36} defaultValue={x.decimals ?? ""} onBlur={(e) => { const v = e.target.value === "" ? null : Math.floor(Number(e.target.value)); if (v !== x.decimals && (v === null || (v >= 0 && v <= 36))) patch(x.id, { decimals: v }); }} /></div>
                {!x.contract_address && <p className="text-xs text-destructive sm:col-span-4">{t("pmContractMissing")}</p>}
              </>
            )}
          </div>
        ))}
      </section>
      <section className={`${pmCard} space-y-3`}>
        <h2 className="font-bold">{t("pmAddAsset")}</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="space-y-1"><Label>{t("payNetwork")}</Label><select className={sel} value={a.network_id} onChange={(e) => setA({ ...a, network_id: e.target.value })}><option value="">—</option>{nets.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
          <div className="space-y-1"><Label>{t("pmAsset")}</Label><Input dir="ltr" value={a.asset} onChange={(e) => setA({ ...a, asset: e.target.value })} placeholder="USDT" /></div>
          <div className="space-y-1 sm:col-span-2"><Label>{t("payContract")}</Label><Input dir="ltr" value={a.contract_address} onChange={(e) => setA({ ...a, contract_address: e.target.value })} /></div>
          <div className="space-y-1"><Label>{t("pmDecimals")}</Label><Input type="number" min={0} max={36} value={a.decimals} onChange={(e) => setA({ ...a, decimals: e.target.value })} /></div>
          <div className="flex flex-wrap items-end gap-3 text-sm">
            <label className="flex items-center gap-1"><Switch checked={a.is_native} onCheckedChange={(v) => setA({ ...a, is_native: v })} />{t("pmNative")}</label>
            <label className="flex items-center gap-1"><Switch checked={a.is_stable_usd} onCheckedChange={(v) => setA({ ...a, is_stable_usd: v })} />{t("pmStable")}</label>
          </div>
        </div>
        <Button variant="gold" onClick={add}>{t("pmAddAsset")}</Button>
      </section>
    </div>
  );
}
