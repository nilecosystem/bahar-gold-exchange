import { createFileRoute } from "@tanstack/react-router";
import { storePageHead } from "@/lib/page-head";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useIsAdmin } from "@/lib/auth";
import { formatDate, formatMoney, useI18n, type DictKey } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => storePageHead("مدیریت فروشگاه", "مدیریت سکه‌ها، قیمت‌ها، سفارش‌ها و درخواست‌های فروشگاه سکه بهار."),
  component: Admin,
});

function Admin() {
  const { t } = useI18n();
  const { user } = Route.useRouteContext();
  const isAdmin = useIsAdmin(user.id);
  if (!isAdmin) return <main className="mx-auto max-w-lg px-4 py-10 text-muted-foreground">{t("notAdmin")}</main>;
  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-4 text-2xl font-bold">{t("navAdmin")}</h1>
      <Tabs defaultValue="orders">
        <TabsList className="flex h-auto flex-wrap">
          <TabsTrigger value="orders">{t("admOrders")}</TabsTrigger>
          <TabsTrigger value="kyc">{t("admKyc")}</TabsTrigger>
          <TabsTrigger value="market">{t("admMarket")}</TabsTrigger>
          <TabsTrigger value="products">{t("admProducts")}</TabsTrigger>
          <TabsTrigger value="tickets">{t("admTickets")}</TabsTrigger>
        </TabsList>
        <TabsContent value="orders"><OrdersAdmin /></TabsContent>
        <TabsContent value="kyc"><KycAdmin /></TabsContent>
        <TabsContent value="market"><MarketAdmin /></TabsContent>
        <TabsContent value="products"><ProductsAdmin /></TabsContent>
        <TabsContent value="tickets"><TicketsAdmin /></TabsContent>
      </Tabs>
    </main>
  );
}

const card = "rounded-xl border border-border bg-card p-4";

function OrdersAdmin() {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const [codes, setCodes] = useState<Record<string, string>>({});
  const { data } = useQuery({
    queryKey: ["adm-orders"],
    queryFn: async () => (await supabase.from("orders").select("*, products(name_fa,name_en)").order("created_at", { ascending: false }).limit(200)).data ?? [],
  });
  const users = useProfilesMap();
  const refresh = () => qc.invalidateQueries({ queryKey: ["adm-orders"] });
  const setStatus = async (id: string, status: "paid" | "ready" | "cancelled") => {
    const { error } = await supabase.from("orders").update({ status }).eq("id", id);
    if (error) toast.error(t("genericError")); else refresh();
  };
  const handOver = async (id: string) => {
    const { data: ok } = await supabase.rpc("hand_over", { _order: id, _code: (codes[id] ?? "").trim() });
    if (!ok) { toast.error(t("wrongCode")); return; }
    toast.success(t("done")); refresh();
  };
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const handed = data?.filter((o) => o.status === "handed_over" && o.handed_over_at && new Date(o.handed_over_at) >= monthStart).length ?? 0;

  return (
    <div className="mt-4 space-y-3">
      <div className={`${card} flex items-center justify-between`}>
        <span className="text-sm text-muted-foreground">{t("monthHandedOver")}</span>
        <span className="tabular text-2xl font-extrabold text-primary">{formatMoney(handed, lang)}</span>
      </div>
      {data?.length === 0 && <p className="text-muted-foreground">{t("nothing")}</p>}
      {data?.map((o) => (
        <div key={o.id} className={card}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <b>{formatMoney(o.qty, lang)} × {lang === "fa" ? o.products?.name_fa : o.products?.name_en}</b>
            <Badge variant="secondary">{t(`st_${o.status}` as DictKey)}</Badge>
          </div>
          <p className="mt-1 text-sm">{users[o.user_id]?.full_name ?? users[o.user_id]?.email} · <span dir="ltr">{users[o.user_id]?.mobile}</span></p>
          <p className="tabular text-sm text-primary">{formatMoney(o.total, lang)} {t("toman")} · {o.branch} · {formatDate(o.created_at, lang)}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {o.status === "pending_payment" && <Button size="sm" onClick={() => setStatus(o.id, "paid")}>{t("markPaid")}</Button>}
            {o.status === "paid" && <Button size="sm" onClick={() => setStatus(o.id, "ready")}>{t("markReady")}</Button>}
            {o.status === "ready" && (
              <div className="flex gap-2">
                <Input dir="ltr" inputMode="numeric" maxLength={6} placeholder="000000" className="w-28" value={codes[o.id] ?? ""} onChange={(e) => setCodes({ ...codes, [o.id]: e.target.value })} />
                <Button size="sm" variant="gold" onClick={() => handOver(o.id)}>{t("handOver")}</Button>
              </div>
            )}
            {(o.status === "pending_payment" || o.status === "paid") && <Button size="sm" variant="outline" onClick={() => setStatus(o.id, "cancelled")}>{t("cancel")}</Button>}
          </div>
        </div>
      ))}
    </div>
  );
}

function useProfilesMap() {
  const { data } = useQuery({
    queryKey: ["adm-profiles"],
    queryFn: async () => (await supabase.from("profiles").select("*").order("updated_at", { ascending: false })).data ?? [],
  });
  return Object.fromEntries((data ?? []).map((p) => [p.id, p]));
}

function KycAdmin() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["adm-profiles"],
    queryFn: async () => (await supabase.from("profiles").select("*").order("updated_at", { ascending: false })).data ?? [],
  });
  const decide = async (id: string, kyc_status: "approved" | "rejected") => {
    const kyc_note = kyc_status === "rejected" ? window.prompt(t("reject")) ?? null : null;
    const { error } = await supabase.from("profiles").update({ kyc_status, kyc_note }).eq("id", id);
    if (error) toast.error(t("genericError")); else qc.invalidateQueries({ queryKey: ["adm-profiles"] });
  };
  const list = data?.filter((p) => p.kyc_status !== "none") ?? [];
  return (
    <div className="mt-4 space-y-3">
      {list.length === 0 && <p className="text-muted-foreground">{t("nothing")}</p>}
      {list.map((p) => (
        <div key={p.id} className={card}>
          <div className="flex items-center justify-between"><b>{p.full_name}</b><Badge variant="secondary">{t(`kyc_${p.kyc_status}` as DictKey)}</Badge></div>
          <dl className="mt-2 grid grid-cols-2 gap-1 text-sm" dir="ltr">
            <span>{p.email}</span><span>{p.mobile}</span><span>ID: {p.national_id}</span><span>Card: {p.card_number}</span>
          </dl>
          {p.kyc_status === "pending" && (
            <div className="mt-3 flex gap-2">
              <Button size="sm" variant="gold" onClick={() => decide(p.id, "approved")}>{t("approve")}</Button>
              <Button size="sm" variant="outline" onClick={() => decide(p.id, "rejected")}>{t("reject")}</Button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function MarketAdmin() {
  const { t } = useI18n();
  const [m, setM] = useState({ gold_usd_oz: "", usd_rate: "", spread_pct: "", sales_open: true });
  useEffect(() => {
    supabase.from("market").select("*").eq("id", 1).single().then(({ data }) => {
      if (data) setM({ gold_usd_oz: String(data.gold_usd_oz), usd_rate: String(data.usd_rate), spread_pct: String(data.spread_pct), sales_open: data.sales_open });
    });
  }, []);
  const save = async () => {
    const { error } = await supabase.from("market").update({
      gold_usd_oz: Number(m.gold_usd_oz), usd_rate: Number(m.usd_rate), spread_pct: Number(m.spread_pct), sales_open: m.sales_open,
    }).eq("id", 1);
    if (error) toast.error(t("genericError")); else toast.success(t("saved"));
  };
  return (
    <div className={`${card} mt-4 max-w-md space-y-3`}>
      <div className="space-y-1"><Label>{t("goldOz")}</Label><Input dir="ltr" type="number" value={m.gold_usd_oz} onChange={(e) => setM({ ...m, gold_usd_oz: e.target.value })} /></div>
      <div className="space-y-1"><Label>{t("usdRate")}</Label><Input dir="ltr" type="number" value={m.usd_rate} onChange={(e) => setM({ ...m, usd_rate: e.target.value })} /></div>
      <div className="space-y-1"><Label>{t("spread")}</Label><Input dir="ltr" type="number" step="0.1" value={m.spread_pct} onChange={(e) => setM({ ...m, spread_pct: e.target.value })} /></div>
      <label className="flex items-center gap-2 text-sm"><Switch checked={m.sales_open} onCheckedChange={(v) => setM({ ...m, sales_open: v })} />{t("salesOpen")}</label>
      <Button variant="gold" onClick={save}>{t("save")}</Button>
    </div>
  );
}

function ProductsAdmin() {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["adm-products"], queryFn: async () => (await supabase.from("products").select("*").order("sort")).data ?? [] });
  const [edit, setEdit] = useState<Record<string, { stock: string; premium: string }>>({});
  const save = async (sku: string) => {
    const e = edit[sku]; if (!e) return;
    const { error } = await supabase.from("products").update({ stock: Number(e.stock), premium: Number(e.premium) }).eq("sku", sku);
    if (error) toast.error(t("genericError")); else { toast.success(t("saved")); qc.invalidateQueries({ queryKey: ["adm-products"] }); }
  };
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      {data?.map((p) => {
        const e = edit[p.sku] ?? { stock: String(p.stock), premium: String(p.premium) };
        return (
          <div key={p.sku} className={`${card} space-y-2`}>
            <b>{lang === "fa" ? p.name_fa : p.name_en}</b>
            <div className="space-y-1"><Label>{t("stock")}</Label><Input dir="ltr" type="number" value={e.stock} onChange={(x) => setEdit({ ...edit, [p.sku]: { ...e, stock: x.target.value } })} /></div>
            <div className="space-y-1"><Label>{t("premium")}</Label><Input dir="ltr" type="number" value={e.premium} onChange={(x) => setEdit({ ...edit, [p.sku]: { ...e, premium: x.target.value } })} /></div>
            <Button size="sm" variant="gold" onClick={() => save(p.sku)}>{t("save")}</Button>
          </div>
        );
      })}
    </div>
  );
}

function TicketsAdmin() {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const [replies, setReplies] = useState<Record<string, string>>({});
  const { data } = useQuery({ queryKey: ["adm-tickets"], queryFn: async () => (await supabase.from("tickets").select("*").order("created_at", { ascending: false })).data ?? [] });
  const send = async (id: string) => {
    const { error } = await supabase.from("tickets").update({ reply: replies[id] ?? "", status: "answered" }).eq("id", id);
    if (error) toast.error(t("genericError")); else qc.invalidateQueries({ queryKey: ["adm-tickets"] });
  };
  return (
    <div className="mt-4 space-y-3">
      {data?.length === 0 && <p className="text-muted-foreground">{t("nothing")}</p>}
      {data?.map((tk) => (
        <div key={tk.id} className={card}>
          <b>{tk.subject}</b> <span className="text-xs text-muted-foreground">{formatDate(tk.created_at, lang)}</span>
          <p className="mt-1 whitespace-pre-wrap text-sm">{tk.message}</p>
          {tk.reply ? <p className="mt-2 rounded-md bg-muted p-2 text-sm">{tk.reply}</p> : (
            <div className="mt-2 flex gap-2">
              <Input value={replies[tk.id] ?? ""} onChange={(e) => setReplies({ ...replies, [tk.id]: e.target.value })} />
              <Button size="sm" onClick={() => send(tk.id)}>{t("send")}</Button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
