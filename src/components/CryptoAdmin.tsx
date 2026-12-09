import { adminRefresh } from "@/lib/admin-refresh";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";

export function CryptoAdmin() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [f, setF] = useState({ symbol: "", name: "", chain: "", contract: "" });
  const { data } = useQuery({ queryKey: ["adm-crypto"], queryFn: async () => (await supabase.from("crypto_assets").select("*").order("sort").limit(2000)).data ?? [] });
  const reload = () => qc.invalidateQueries({ queryKey: ["adm-crypto"] });
  const add = async () => {
    const symbol = f.symbol.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!symbol || symbol.length > 20) { toast.error(t("cryptoBadSymbol")); return; }
    const contract = f.contract.trim().slice(0, 120) || null;
    const { error } = await supabase.from("crypto_assets").upsert({ symbol, name: f.name.trim().slice(0, 60) || symbol, chain: f.chain.trim().slice(0, 30) || null, contract, enabled: true });
    if (error) { toast.error(error.message); return; }
    setF({ symbol: "", name: "", chain: "", contract: "" }); toast.success(t("saved")); reload();
    void adminRefresh("/api/public/refresh-crypto");
  };
  const del = async (s: string) => { if (!confirm(t("cryptoConfirmDel"))) return; await supabase.from("crypto_assets").delete().eq("symbol", s); reload(); };
  const toggle = async (s: string, v: boolean) => { await supabase.from("crypto_assets").update({ enabled: v }).eq("symbol", s); reload(); };
  const saveContract = async (s: string, chain: string, contract: string) => { await supabase.from("crypto_assets").update({ chain: chain || null, contract: contract || null }).eq("symbol", s); toast.success(t("saved")); };
  const rows = (data ?? []).filter((c) => !q || c.symbol.includes(q.toUpperCase()));
  return (
    <div className="space-y-4">
      <section className="space-y-2 rounded-xl border border-border bg-card p-4">
        <h2 className="font-bold">{t("cryptoAdd")}</h2>
        <div className="grid gap-2 sm:grid-cols-4">
          <Input dir="ltr" placeholder="Symbol (BTC)" value={f.symbol} onChange={(e) => setF({ ...f, symbol: e.target.value })} />
          <Input placeholder={t("cryptoName")} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <Input dir="ltr" placeholder="Network (ERC20, TRC20…)" value={f.chain} onChange={(e) => setF({ ...f, chain: e.target.value })} />
          <Input dir="ltr" placeholder="Contract 0x…" value={f.contract} onChange={(e) => setF({ ...f, contract: e.target.value })} />
        </div>
        <Button variant="gold" onClick={add}>{t("cryptoAdd")}</Button>
        <p className="text-xs text-muted-foreground">{t("cryptoAddHelp")}</p>
      </section>
      <Input placeholder={t("cryptoSearch")} value={q} onChange={(e) => setQ(e.target.value)} />
      <p className="text-xs text-muted-foreground">{rows.length} / {data?.length ?? 0}</p>
      <div className="space-y-2">
        {rows.slice(0, 150).map((c) => <Row key={c.symbol} c={c} onDel={del} onToggle={toggle} onSave={saveContract} />)}
      </div>
    </div>
  );
}

function Row({ c, onDel, onToggle, onSave }: { c: { symbol: string; chain: string | null; contract: string | null; enabled: boolean; price_usd: number | null }; onDel: (s: string) => void; onToggle: (s: string, v: boolean) => void; onSave: (s: string, ch: string, co: string) => void }) {
  const { t } = useI18n();
  const [chain, setChain] = useState(c.chain ?? ""); const [contract, setContract] = useState(c.contract ?? "");
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-2 text-sm">
      <b className="w-20" dir="ltr">{c.symbol}</b>
      <span className="w-24 text-xs text-muted-foreground" dir="ltr">${c.price_usd ?? "—"}</span>
      <Input className="h-8 w-28" dir="ltr" placeholder="Network" value={chain} onChange={(e) => setChain(e.target.value)} />
      <Input className="h-8 min-w-40 flex-1" dir="ltr" placeholder="Contract" value={contract} onChange={(e) => setContract(e.target.value)} />
      <Button size="sm" variant="outline" onClick={() => onSave(c.symbol, chain.trim(), contract.trim())}>{t("save")}</Button>
      <Button size="sm" variant="outline" onClick={() => onToggle(c.symbol, !c.enabled)}>{c.enabled ? t("cryptoHide") : t("cryptoShow")}</Button>
      <Button size="sm" variant="destructive" onClick={() => onDel(c.symbol)}>{t("delete")}</Button>
    </div>
  );
}
