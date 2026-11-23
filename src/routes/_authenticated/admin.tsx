import { ShipmentAdmin } from "@/components/ShipmentAdmin";
import { CommerceSettingsAdmin } from '@/components/CommerceSettingsAdmin';
import { InvestmentPaymentsAdmin } from '@/components/InvestmentPaymentsAdmin';
import { validNetworkAsset } from '@/lib/commerce-rules';
import { CryptoOrdersAdmin } from "@/components/CryptoOrdersAdmin";
import { InvestAdmin } from "@/components/InvestAdmin";
import { CryptoAdmin } from "@/components/CryptoAdmin";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { storePageHead } from "@/lib/page-head";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { FileText, Minus, Plus, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DELIVERY, VALIDITY } from "@/lib/digital-terms";
import { SiteTextAdmin } from "@/components/SiteTextAdmin";
import { LandingAdmin } from "@/components/LandingAdmin";
import { LaunchAdmin } from "@/components/LaunchAdmin";
import { TokenPagesAdmin } from "@/components/TokenPagesAdmin";
import { PresaleAdmin } from "@/components/presale/PresaleAdmin";
import { MenuAdmin } from "@/components/MenuAdmin";
import { supabase } from "@/integrations/supabase/client";
import { useIsAdmin } from "@/lib/auth";
import { formatDate, formatMoney, useI18n, type DictKey } from "@/lib/i18n";
import { draftListing } from "@/lib/listing.functions";
import { InstallApp } from "@/components/InstallApp";
import { ShippingAdmin } from "@/components/ShippingAdmin";
import { categoryGroup, groupLabels, storefrontGroups, type StorefrontGroup } from "@/lib/storefront";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => storePageHead("مدیریت فروشگاه", "مدیریت محصولات، دسته‌ها، قیمت‌ها، پرداخت و سفارش‌های فروشگاه NileEcosystem.com."),
  component: Admin,
});

function Admin() {
  const { t } = useI18n();
  const { user } = Route.useRouteContext();
  const isAdmin = useIsAdmin(user.id);
  if (!isAdmin) return <main className="mx-auto max-w-lg px-4 py-10 text-muted-foreground">{t("notAdmin")}</main>;
  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h1 className="text-2xl font-bold">{t("navAdmin")}</h1><InstallApp manifest="/manifest-admin.webmanifest" icon="/admin-apple-touch-icon.png" /></div>
      <Tabs defaultValue="orders">
        <TabsList className="flex h-auto flex-wrap">
          <TabsTrigger value="orders">{t("admOrders")}</TabsTrigger>
          <TabsTrigger value="sitetext">{t("admSiteText")}</TabsTrigger>
          <TabsTrigger value="landing">{t("lnAdmTitle")}</TabsTrigger>
          <TabsTrigger value="launch">{t("lcTab")}</TabsTrigger>
          <TabsTrigger value="tokenPages">{t("tpTab")}</TabsTrigger>
          <TabsTrigger value="tokenSales">{t("slTab")}</TabsTrigger>
          <TabsTrigger value="catalog">{t("admProducts")}</TabsTrigger>
          <TabsTrigger value="market">{t("admMarket")}</TabsTrigger>
          <TabsTrigger value="payments">{t("admPayments")}</TabsTrigger>
          <TabsTrigger value="delivery">{t("admDelivery")}</TabsTrigger>
          <TabsTrigger value="shipping">{t("admShipping")}</TabsTrigger>
          <TabsTrigger value="kyc">{t("admKyc")}</TabsTrigger>
          <TabsTrigger value="shipments">{t("admShipments")}</TabsTrigger>
          <TabsTrigger value="crypto">{t("admCrypto")}</TabsTrigger>
          <TabsTrigger value="cryptoOrders">{t("admDev")}</TabsTrigger>
          <TabsTrigger value="invest">{t("admInvest")}</TabsTrigger>
          <TabsTrigger value="tickets">{t("admTickets")}</TabsTrigger>
        </TabsList>
        <TabsContent value="orders"><OrdersAdmin /></TabsContent>
        <TabsContent value="landing"><LandingAdmin /></TabsContent>
        <TabsContent value="launch"><LaunchAdmin /></TabsContent>
        <TabsContent value="tokenPages"><TokenPagesAdmin /></TabsContent>
        <TabsContent value="tokenSales"><PresaleAdmin /></TabsContent>
        <TabsContent value="catalog"><CatalogAdmin /></TabsContent>
        <TabsContent value="market"><AnnouncementAdmin /><MarketAdmin /></TabsContent>
        <TabsContent value="payments"><PaymentsAdmin /></TabsContent>
        <TabsContent value="delivery"><DeliveryAdmin /></TabsContent>
        <TabsContent value="shipping"><ShippingAdmin /></TabsContent>
        <TabsContent value="sitetext"><div className="space-y-6"><MenuAdmin /><SiteTextAdmin /></div></TabsContent>
        <TabsContent value="kyc"><KycAdmin /></TabsContent>
        <TabsContent value="shipments"><ShipmentAdmin /></TabsContent>
        <TabsContent value="crypto"><CryptoAdmin /></TabsContent>
        <TabsContent value="cryptoOrders"><CryptoOrdersAdmin /></TabsContent>
        <TabsContent value="invest"><InvestAdmin /></TabsContent>
        <TabsContent value="tickets"><TicketsAdmin /></TabsContent>
      </Tabs>
    </main>
  );
}

/** Resize an uploaded photo in the browser and return a compact WEBP data URL. */
async function photoToDataUrl(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const size = 640, scale = Math.min(1, size / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/webp", 0.75);
}

function PhotoPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { t } = useI18n();
  return (
    <div className="flex items-center gap-3">
      {value ? <img src={value} alt="" className="size-16 rounded-md object-cover" /> : <div className="size-16 rounded-md bg-muted" />}
      <label className="inline-flex h-9 cursor-pointer items-center rounded-md border border-input px-3 text-sm">
        {t("uploadPhoto")}
        <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={async (e) => {
          const f = e.target.files?.[0]; if (!f) return;
          if (f.size > 8_000_000 || !/^image\/(png|jpeg|webp)$/.test(f.type)) { toast.error(t("photoInvalid")); return; }
          onChange(await photoToDataUrl(f));
        }} />
      </label>
      {value && <Button size="sm" variant="outline" onClick={() => onChange("")}>{t("delete")}</Button>}
    </div>
  );
}

const card = "rounded-xl border border-border bg-card/90 p-4 backdrop-blur";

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
  const navigate = useNavigate();
  const issue = async (id: string) => {
    const { data: iid, error } = await supabase.rpc("issue_invoice", { _order: id });
    if (error || !iid) { toast.error(error?.message.includes("not_paid") ? t("not_paid") : t("genericError")); return; }
    navigate({ to: "/invoice/$id", params: { id: iid } });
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
      {!!data?.length && (
        <div className={`${card} overflow-x-auto p-0`}>
          <h2 className="p-4 pb-2 font-bold">{t("allOrders")}</h2>
          <table className="w-full min-w-[560px] text-sm">
            <thead className="text-xs text-muted-foreground"><tr className="border-b border-border">
              <th className="p-3 text-start">{t("customer")}</th><th className="p-3 text-start">{t("product")}</th>
              <th className="p-3 text-start">{t("date")}</th><th className="p-3 text-start">{t("status")}</th>
            </tr></thead>
            <tbody>{data.map((o) => (
              <tr key={o.id} className="border-b border-border last:border-0">
                <td className="p-3">{users[o.user_id]?.full_name || users[o.user_id]?.email}</td>
                <td className="p-3">{formatMoney(o.qty, lang)} × {lang === "fa" ? o.products?.name_fa : o.products?.name_en}</td>
                <td className="p-3 text-muted-foreground">{formatDate(o.created_at, lang)}</td>
                <td className="p-3"><Badge variant="secondary">{t(`st_${o.status}` as DictKey)}</Badge></td>
              </tr>))}</tbody>
          </table>
        </div>
      )}
      {data?.map((o) => (
        <div key={o.id} className={card}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <b>{formatMoney(o.qty, lang)} × {lang === "fa" ? o.products?.name_fa : o.products?.name_en}</b>
            <Badge variant="secondary">{t(`st_${o.status}` as DictKey)}</Badge>
          </div>
          <p className="mt-1 text-sm">{users[o.user_id]?.full_name ?? users[o.user_id]?.email} · <span dir="ltr">{users[o.user_id]?.mobile}</span></p>
          <p className="tabular text-sm text-primary">{formatMoney(o.total, lang)} {t("toman")} · {formatDate(o.created_at, lang)}{o.paid_amount != null && <> · {t("paidAmount")}: {formatMoney(o.paid_amount, lang)}{o.pay_ref && ` (${o.pay_ref})`}</>}</p>
          <p className="text-sm text-muted-foreground">
            {o.delivery_method === "post"
              ? `${t("deliveryPost")}: ${o.province} – ${o.city} – ${o.address} (${o.postal_code}) · ${formatMoney(o.eta_min, lang)}–${formatMoney(o.eta_max, lang)} ${t("days")}`
              : `${t("deliveryPickup")}: ${o.branch}`}
            {o.payment_method ? ` · ${t("payment")}: ${o.payment_method}` : ""}
          </p>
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
            {(o.status === "paid" || o.status === "ready" || o.status === "handed_over") && (
              <Button size="sm" variant="outline" onClick={() => issue(o.id)}><FileText className="size-4" />{t("issueInvoice")}</Button>
            )}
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

type KycLevelRow = { level: number; name_fa: string; name_en: string; description_fa: string | null; description_en: string | null; active: boolean; sort: number };

function useKycLevels() {
  const { data } = useQuery({
    queryKey: ["kyc-levels"],
    queryFn: async () => (await supabase.from("kyc_levels").select("*").order("sort")).data ?? [],
  });
  return (data ?? []) as KycLevelRow[];
}

function KycLevelsEditor() {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const levels = useKycLevels();
  const refresh = () => qc.invalidateQueries({ queryKey: ["kyc-levels"] });
  const patch = async (level: number, p: Partial<KycLevelRow>) => {
    const { error } = await supabase.from("kyc_levels").update(p).eq("level", level);
    if (error) toast.error(t("genericError")); else { toast.success(t("saved")); refresh(); }
  };
  const add = async () => {
    const next = Math.max(0, ...levels.map((l) => l.level)) + 1;
    if (next > 9) return;
    const { error } = await supabase.from("kyc_levels").insert({ level: next, name_fa: `سطح ${next}`, name_en: `Level ${next}`, sort: next });
    if (error) toast.error(t("genericError")); else refresh();
  };
  return (
    <section className={`${card} space-y-3`}>
      <h2 className="font-bold">{t("kycLevelsTitle")}</h2>
      <p className="text-xs text-muted-foreground">{t("kycLevelsEditHelp")}</p>
      {levels.map((l) => (
        <div key={l.level} className="space-y-2 border-b border-border pb-3 last:border-0">
          <div className="flex items-center justify-between gap-2">
            <b>{t("kycLevelNumber")} {l.level}</b>
            <label className="flex items-center gap-2 text-sm"><Switch checked={l.active} onCheckedChange={(v) => patch(l.level, { active: v })} />{t("kycLevelActive")}</label>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Input defaultValue={l.name_fa} placeholder={t("pmNameFa")} onBlur={(e) => e.target.value !== l.name_fa && patch(l.level, { name_fa: e.target.value })} />
            <Input dir="ltr" defaultValue={l.name_en} placeholder={t("pmNameEn")} onBlur={(e) => e.target.value !== l.name_en && patch(l.level, { name_en: e.target.value })} />
          </div>
          <Textarea rows={2} defaultValue={(lang === "fa" ? l.description_fa : l.description_en) ?? ""} placeholder={t("descFa")} onBlur={(e) => patch(l.level, lang === "fa" ? { description_fa: e.target.value } : { description_en: e.target.value })} />
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={add}><Plus className="size-4" />{t("kycAddLevel")}</Button>
    </section>
  );
}

function KycAdmin() {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const levels = useKycLevels().filter((l) => l.active);
  const { data } = useQuery({
    queryKey: ["adm-profiles"],
    queryFn: async () => (await supabase.from("profiles").select("*").order("updated_at", { ascending: false })).data ?? [],
  });
  const update = async (id: string, patch: { kyc_status?: "approved" | "rejected" | "none" | "pending"; kyc_note?: string | null; kyc_level?: number }) => {
    const { error } = await supabase.from("profiles").update(patch).eq("id", id);
    if (error) toast.error(t("genericError")); else qc.invalidateQueries({ queryKey: ["adm-profiles"] });
  };
  const list = data ?? [];
  return (
    <div className="mt-4 space-y-3">
      <KycLevelsEditor />
      <p className="text-sm text-muted-foreground">{t("kycLevelsHelp")}</p>
      {list.length === 0 && <p className="text-muted-foreground">{t("nothing")}</p>}
      {list.map((p) => (
        <div key={p.id} className={card}>
          <div className="flex items-center justify-between"><b>{p.full_name}</b><Badge variant="secondary">{t(`kyc_${p.kyc_status}` as DictKey)}</Badge></div>
          <dl className="mt-2 grid grid-cols-2 gap-1 text-sm" dir="ltr">
            <span>{p.email}</span><span>{p.mobile}</span><span>ID: {p.national_id}</span><span>Card: {p.card_number}</span>
          </dl>
          {p.kyc_status === "pending" && (
            <div className="mt-3 flex gap-2">
              <Button size="sm" variant="gold" onClick={() => update(p.id, { kyc_status: "approved", kyc_note: null, kyc_level: Math.max(1, p.kyc_level) })}>{t("approve")}</Button>
              <Button size="sm" variant="outline" onClick={() => update(p.id, { kyc_status: "rejected", kyc_note: window.prompt(t("reject")) ?? null })}>{t("reject")}</Button>
            </div>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span>{t("kycLevel")}:</span>
            {[0, ...levels.map((x) => x.level)].map((l) => (
              <Button
                key={l}
                size="sm"
                variant={p.kyc_level === l ? "gold" : "outline"}
                onClick={() => update(p.id, l === 0 ? { kyc_level: 0, kyc_status: "none", kyc_note: null } : { kyc_level: l, kyc_status: "approved", kyc_note: null })}
              >
                {l === 0 ? t("kycL0" as DictKey) : (levels.find((x) => x.level === l)?.[lang === "fa" ? "name_fa" : "name_en"] ?? t(`kycL${l}` as DictKey))}
              </Button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function AnnouncementAdmin() {
  const { t } = useI18n();
  const [a, setA] = useState({ fa: "", en: "" });
  useEffect(() => { supabase.from("market").select("announcement_fa, announcement_en").eq("id", 1).single().then(({ data }) => data && setA({ fa: data.announcement_fa ?? "", en: data.announcement_en ?? "" })); }, []);
  const save = async () => {
    const { error } = await supabase.from("market").update({ announcement_fa: a.fa.trim() || null, announcement_en: a.en.trim() || null }).eq("id", 1);
    if (error) toast.error(t("genericError")); else toast.success(t("saved"));
  };
  return (
    <div className={`${card} mt-4 max-w-md space-y-3`}>
      <h2 className="font-bold">{t("announcement")}</h2>
      <p className="text-xs text-muted-foreground">{t("announcementHelp")}</p>
      <Textarea rows={4} placeholder={t("descFa")} value={a.fa} onChange={(e) => setA({ ...a, fa: e.target.value })} />
      <Textarea rows={4} dir="ltr" placeholder={t("descEn")} value={a.en} onChange={(e) => setA({ ...a, en: e.target.value })} />
      <div className="flex gap-2">
        <Button variant="gold" onClick={save}>{t("save")}</Button>
        <Button variant="outline" onClick={() => setA({ fa: "", en: "" })}>{t("clear")}</Button>
      </div>
    </div>
  );
}

function MarketAdmin() {
  const { t, lang } = useI18n();
  const [m, setM] = useState({ gold_usd_oz: "", usd_rate: "", spread_pct: "", sales_open: true, price_mode: "live" });
  const [info, setInfo] = useState<{ at: string | null; err: string | null; src: string | null }>({ at: null, err: null, src: null });
  const load = () =>
    supabase.from("market").select("*").eq("id", 1).single().then(({ data }) => {
      if (!data) return;
      setM({ gold_usd_oz: String(data.gold_usd_oz), usd_rate: String(data.usd_rate), spread_pct: String(data.spread_pct), sales_open: data.sales_open, price_mode: data.price_mode });
      setInfo({ at: data.live_fetched_at, err: data.live_error, src: data.live_source });
    });
  useEffect(() => { load(); }, []);
  const save = async () => {
    const patch = m.price_mode === "manual"
      ? { gold_usd_oz: Number(m.gold_usd_oz), usd_rate: Number(m.usd_rate), spread_pct: Number(m.spread_pct), sales_open: m.sales_open, price_mode: m.price_mode }
      : { spread_pct: Number(m.spread_pct), sales_open: m.sales_open, price_mode: m.price_mode, live_fetched_at: null };
    const { error } = await supabase.from("market").update(patch).eq("id", 1);
    if (error) { toast.error(t("genericError")); return; }
    toast.success(t("saved"));
    if (m.price_mode === "live") { await fetch("/api/public/refresh-prices", { method: "POST" }); load(); }
  };
  const live = m.price_mode === "live";
  return (
    <div className={`${card} mt-4 max-w-md space-y-3`}>
      <div className="flex gap-2">
        <Button size="sm" variant={live ? "gold" : "outline"} onClick={() => setM({ ...m, price_mode: "live" })}>{t("modeLive")}</Button>
        <Button size="sm" variant={!live ? "gold" : "outline"} onClick={() => setM({ ...m, price_mode: "manual" })}>{t("modeManual")}</Button>
      </div>
      {live && (
        <p className="text-xs text-muted-foreground">
          {t("liveHelp")} {info.src && <span dir="ltr">({info.src})</span>} {info.at && `· ${formatDate(info.at, lang)}`}
          {info.err && <span className="block text-destructive">{t("liveError")}</span>}
        </p>
      )}
      <div className="space-y-1"><Label>{t("goldOz")}</Label><Input dir="ltr" type="number" disabled={live} value={m.gold_usd_oz} onChange={(e) => setM({ ...m, gold_usd_oz: e.target.value })} /></div>
      <div className="space-y-1"><Label>{t("usdRate")}</Label><Input dir="ltr" type="number" disabled={live} value={m.usd_rate} onChange={(e) => setM({ ...m, usd_rate: e.target.value })} /></div>
      <div className="space-y-1"><Label>{t("spread")}</Label><Input dir="ltr" type="number" step="0.1" value={m.spread_pct} onChange={(e) => setM({ ...m, spread_pct: e.target.value })} /></div>
      <label className="flex items-center gap-2 text-sm"><Switch checked={m.sales_open} onCheckedChange={(v) => setM({ ...m, sales_open: v })} />{t("salesOpen")}</label>
      <Button variant="gold" onClick={save}>{t("save")}</Button>
    </div>
  );
}

type ProductForm = { sku: string; name_fa: string; name_en: string; description_fa: string; description_en: string; weight_g: string; fineness: string; premium: string; stock: string; category_id: string; image_url: string; fixed_price: string; price_usd: string; validity: string; delivery_method: string; restrictions_fa: string; restrictions_en: string; refund_fa: string; refund_en: string };
const emptyProduct: ProductForm = { sku: "", name_fa: "", name_en: "", description_fa: "", description_en: "", weight_g: "", fineness: "0.995", premium: "0", stock: "0", category_id: "", image_url: "", fixed_price: "", price_usd: "", validity: "", delivery_method: "", restrictions_fa: "", restrictions_en: "", refund_fa: "", refund_en: "" };

function CatalogAdmin() {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const draft = useServerFn(draftListing);
  const { data: cats } = useQuery({ queryKey: ["adm-cats"], queryFn: async () => (await supabase.from("categories").select("*").order("sort")).data ?? [] });
  const { data: products } = useQuery({ queryKey: ["adm-products"], queryFn: async () => (await supabase.from("products").select("*").order("sort")).data ?? [] });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["adm-products"] }); qc.invalidateQueries({ queryKey: ["adm-cats"] }); qc.invalidateQueries({ queryKey: ["categories"] }); qc.invalidateQueries({ queryKey: ["prices"] }); };
  const [cat, setCat] = useState({ fa: "", en: "", dfa: "", den: "", img: "" });
  const [newGroup, setNewGroup] = useState<StorefrontGroup>("other");
  const [form, setForm] = useState<ProductForm>(emptyProduct);
  const [editing, setEditing] = useState<string | null>(null);
  const [row, setRow] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [prem, setPrem] = useState<Record<string, string>>({});

  const addCat = async () => {
    if (!cat.fa.trim() || !cat.en.trim()) return;
    const { error } = await supabase.from("categories").insert({ name_fa: cat.fa.trim(), name_en: cat.en.trim(), description_fa: cat.dfa || null, description_en: cat.den || null, image_url: cat.img || null, storefront_group: newGroup, sort: (cats?.length ?? 0) + 1 });
    if (error) toast.error(t("genericError")); else { setCat({ fa: "", en: "", dfa: "", den: "", img: "" }); refresh(); }
  };
  const patchCat = async (id: string, patch: { active?: boolean; storefront_group?: StorefrontGroup }) => {
    const { error } = await supabase.from("categories").update(patch).eq("id", id); if (error) toast.error(t("genericError")); else refresh();
  };
  const delCat = async (id: string) => {
    if (!window.confirm(t("confirmDelete"))) return;
    const { error } = await supabase.from("categories").delete().eq("id", id); if (error) toast.error(t("genericError")); else refresh();
  };
  const patchProduct = async (sku: string, patch: { stock?: number; active?: boolean; premium?: number; category_id?: string | null }) => {
    const { error } = await supabase.from("products").update(patch).eq("sku", sku);
    if (error) toast.error(t("genericError")); else refresh();
  };
  const delProduct = async (sku: string) => {
    if (!window.confirm(t("confirmDelete"))) return;
    const { error } = await supabase.from("products").delete().eq("sku", sku);
    if (error) toast.error(t("productHasOrders")); else refresh();
  };
  const addProduct = async () => {
    const usd = form.price_usd.trim() ? Number(form.price_usd) : null;
    const fixed = usd !== null ? usd : form.fixed_price.trim() ? Number(form.fixed_price) : null;
    const weight = fixed ? Number(form.weight_g) || 0 : Number(form.weight_g), fin = fixed ? Number(form.fineness) || 0 : Number(form.fineness);
    if (!/^[a-z0-9-]{2,40}$/.test(form.sku) || !form.name_fa.trim() || !form.name_en.trim() || (fixed !== null && !(fixed > 0)) || (fixed === null && (!(weight > 0) || !(fin > 0 && fin <= 1)))) { toast.error(t("invalidProduct")); return; }
    const fields = {
      name_fa: form.name_fa.trim(), name_en: form.name_en.trim(),
      description_fa: form.description_fa || null, description_en: form.description_en || null,
      weight_g: weight, fineness: fin, premium: Number(form.premium) || 0, stock: Math.max(0, Number(form.stock) || 0),
      category_id: form.category_id || null, image_url: form.image_url || null, fixed_price: usd !== null ? null : fixed, price_usd: usd,
      validity: form.validity || null, delivery_method: form.delivery_method || null,
      restrictions_fa: form.restrictions_fa || null, restrictions_en: form.restrictions_en || null,
      refund_fa: form.refund_fa || null, refund_en: form.refund_en || null,
    };
    const { error } = editing
      ? await supabase.from("products").update(fields).eq("sku", editing)
      : await supabase.from("products").insert({ ...fields, sku: form.sku, sort: (products?.length ?? 0) + 1 });
    if (error) toast.error(t("genericError")); else { toast.success(t("saved")); setForm(emptyProduct); setEditing(null); setRow(""); refresh(); }
  };
  const runAi = async (imageDataUrl?: string) => {
    setAiBusy(true);
    try {
      const d = await draft({ data: { imageDataUrl, row: imageDataUrl ? undefined : row } });
      setForm((f) => ({ ...f, name_fa: d.name_fa, name_en: d.name_en, description_fa: d.description_fa, description_en: d.description_en,
        weight_g: d.weight_g ? String(d.weight_g) : f.weight_g, fineness: d.fineness ? String(d.fineness) : f.fineness }));
      toast.success(t("aiDrafted"));
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      toast.error(msg.includes("ai_credits") ? t("aiCredits") : msg.includes("ai_busy") ? t("aiBusy") : t("aiFailed"));
    } finally { setAiBusy(false); }
  };
  const onPhoto = (file?: File) => {
    if (!file) return;
    if (file.size > 5_000_000 || !/^image\/(png|jpeg|webp)$/.test(file.type)) { toast.error(t("photoInvalid")); return; }
    const r = new FileReader(); r.onload = () => runAi(String(r.result)); r.readAsDataURL(file);
  };
  const f = (k: keyof ProductForm) => ({ value: form[k], onChange: (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value }) });

  return (
    <div className="mt-4 space-y-6">
      <section className={`${card} space-y-3`}>
        <h2 className="font-bold">{t("categories")}</h2>
        <p className="text-xs text-muted-foreground">{t("catActivateHint")}</p>
        <div className="flex flex-wrap gap-2">
          {cats?.map((c) => (
            <div key={c.id} className="flex max-w-full flex-wrap items-center gap-2 rounded-md border border-border px-3 py-1.5 text-sm">
              {c.image_url && <img src={c.image_url} alt="" className="size-6 rounded object-cover" />}
              {lang === "fa" ? c.name_fa : c.name_en}
              {(() => {
                const live = products?.some((p) => p.category_id === c.id && p.active && p.stock > 0);
                return <span className={`rounded px-1.5 py-0.5 text-xs ${live ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`}>{t(live ? "catLive" : "catPending")}</span>;
              })()}
              <select className="max-w-full rounded-md border border-input bg-background p-2 text-sm" aria-label={`${t("storefrontGroup")} · ${lang === "fa" ? c.name_fa : c.name_en}`} value={categoryGroup(c.storefront_group)} onChange={(e) => patchCat(c.id, { storefront_group: categoryGroup(e.target.value) })}>
                {storefrontGroups.map((group) => <option key={group} value={group}>{t(groupLabels[group])}</option>)}
              </select>
              <Switch checked={c.active} onCheckedChange={(v) => patchCat(c.id, { active: v })} aria-label={t("visible")} />
              <button onClick={() => delCat(c.id)} aria-label={t("delete")}><Trash2 className="size-4 text-destructive" /></button>
            </div>
          ))}
        </div>
        <div className="space-y-1">
          <Label htmlFor="new-category-group">{t("storefrontGroup")}</Label>
          <select id="new-category-group" className="w-full rounded-md border border-input bg-background p-2 text-sm" value={newGroup} onChange={(e) => setNewGroup(categoryGroup(e.target.value))}>
            {storefrontGroups.map((group) => <option key={group} value={group}>{t(groupLabels[group])}</option>)}
          </select>
        </div>
        <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <Input placeholder={t("nameFa")} value={cat.fa} onChange={(e) => setCat({ ...cat, fa: e.target.value })} />
          <Input placeholder={t("nameEn")} dir="ltr" value={cat.en} onChange={(e) => setCat({ ...cat, en: e.target.value })} />
          <Button variant="gold" onClick={addCat}><Plus className="size-4" />{t("addCategory")}</Button>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <Textarea rows={2} placeholder={t("descFa")} value={cat.dfa} onChange={(e) => setCat({ ...cat, dfa: e.target.value })} />
          <Textarea rows={2} dir="ltr" placeholder={t("descEn")} value={cat.den} onChange={(e) => setCat({ ...cat, den: e.target.value })} />
        </div>
        <PhotoPicker value={cat.img} onChange={(v) => setCat({ ...cat, img: v })} />
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        {products?.map((p) => (
          <div key={p.sku} className={`${card} space-y-2 ${p.active ? "" : "opacity-60"}`}>
            <div className="flex items-start justify-between gap-2">
              {p.image_url && <img src={p.image_url} alt="" className="size-12 rounded-md object-cover" />}
              <div className="flex-1"><b>{lang === "fa" ? p.name_fa : p.name_en}</b><p className="text-xs text-muted-foreground" dir="ltr">{p.sku} · {Number(p.weight_g)} g · {Number(p.fineness)}</p></div>
              <label className="flex items-center gap-1 text-xs"><Switch checked={p.active} onCheckedChange={(v) => patchProduct(p.sku, { active: v })} />{t("visible")}</label>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">{t("stock")}</span>
              <Button size="icon" variant="outline" aria-label="-" onClick={() => patchProduct(p.sku, { stock: Math.max(0, p.stock - 1) })}><Minus className="size-4" /></Button>
              <span className="tabular w-10 text-center font-bold">{formatMoney(p.stock, lang)}</span>
              <Button size="icon" variant="outline" aria-label="+" onClick={() => patchProduct(p.sku, { stock: p.stock + 1 })}><Plus className="size-4" /></Button>
              <Button size="sm" variant="outline" onClick={() => { const v = window.prompt(t("setStock"), String(p.stock)); if (v !== null && Number(v) >= 0) patchProduct(p.sku, { stock: Math.floor(Number(v)) }); }}>{t("setStock")}</Button>
            </div>
            <select className="w-full rounded-md border border-input bg-background p-2 text-sm" value={p.category_id ?? ""} onChange={(e) => patchProduct(p.sku, { category_id: e.target.value || null })}>
              <option value="">{t("noCategory")}</option>
              {cats?.map((c) => <option key={c.id} value={c.id}>{lang === "fa" ? c.name_fa : c.name_en}</option>)}
            </select>
            <div className="flex gap-2">
              <Input dir="ltr" type="number" aria-label={t("premium")} placeholder={t("premium")} value={prem[p.sku] ?? String(p.premium)} onChange={(e) => setPrem({ ...prem, [p.sku]: e.target.value })} />
              <Button size="sm" variant="gold" onClick={() => patchProduct(p.sku, { premium: Number(prem[p.sku] ?? p.premium) })}>{t("save")}</Button>
              <Button size="sm" variant="outline" onClick={() => { setEditing(p.sku); setForm({ sku: p.sku, name_fa: p.name_fa, name_en: p.name_en, description_fa: p.description_fa ?? "", description_en: p.description_en ?? "", weight_g: String(p.weight_g), fineness: String(p.fineness), premium: String(p.premium), stock: String(p.stock), category_id: p.category_id ?? "", image_url: p.image_url ?? "", fixed_price: p.fixed_price != null ? String(p.fixed_price) : "", price_usd: p.price_usd != null ? String(p.price_usd) : "", validity: p.validity ?? "", delivery_method: p.delivery_method ?? "", restrictions_fa: p.restrictions_fa ?? "", restrictions_en: p.restrictions_en ?? "", refund_fa: p.refund_fa ?? "", refund_en: p.refund_en ?? "" }); document.getElementById("product-form")?.scrollIntoView({ behavior: "smooth" }); }}>{t("edit")}</Button>
              <Button size="icon" variant="outline" aria-label={t("delete")} onClick={() => delProduct(p.sku)}><Trash2 className="size-4 text-destructive" /></Button>
            </div>
            <p className="text-xs text-muted-foreground">{t("premium")}</p>
          </div>
        ))}
      </section>

      <section id="product-form" className={`${card} space-y-3`}>
        <h2 className="font-bold">{editing ? `${t("edit")}: ${editing}` : t("addProduct")}</h2>
        <div className="rounded-lg border border-primary/40 p-3 space-y-2">
          <p className="flex items-center gap-1 text-sm font-semibold"><Sparkles className="size-4 text-primary" />{t("aiListing")}</p>
          <p className="text-xs text-muted-foreground">{t("aiListingHelp")}</p>
          <Textarea dir="auto" placeholder={t("aiRowPlaceholder")} value={row} onChange={(e) => setRow(e.target.value)} rows={2} />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" disabled={aiBusy || !row.trim()} onClick={() => runAi()}>{aiBusy ? t("aiWorking") : t("aiFromRow")}</Button>
            <label className={`inline-flex cursor-pointer items-center rounded-md border border-input px-3 text-sm ${aiBusy ? "pointer-events-none opacity-50" : ""}`}>
              {t("aiFromPhoto")}
              <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => onPhoto(e.target.files?.[0])} />
            </label>
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="space-y-1"><Label>{t("sku")}</Label><Input dir="ltr" placeholder="bar-50g" disabled={!!editing} {...f("sku")} /></div>
          <div className="space-y-1"><Label>{t("category")}</Label>
            <select className="w-full rounded-md border border-input bg-background p-2 text-sm" {...f("category_id")}>
              <option value="">{t("noCategory")}</option>
              {cats?.map((c) => <option key={c.id} value={c.id}>{lang === "fa" ? c.name_fa : c.name_en}</option>)}
            </select>
          </div>
          <div className="space-y-1"><Label>{t("nameFa")}</Label><Input {...f("name_fa")} /></div>
          <div className="space-y-1"><Label>{t("nameEn")}</Label><Input dir="ltr" {...f("name_en")} /></div>
          <div className="space-y-1"><Label>{t("descFa")}</Label><Textarea rows={2} {...f("description_fa")} /></div>
          <div className="space-y-1"><Label>{t("descEn")}</Label><Textarea dir="ltr" rows={2} {...f("description_en")} /></div>
          <div className="space-y-1"><Label>{t("weightG")}</Label><Input dir="ltr" type="number" step="0.001" {...f("weight_g")} /></div>
          <div className="space-y-1"><Label>{t("fineness")}</Label><Input dir="ltr" type="number" step="0.001" {...f("fineness")} /></div>
          <div className="space-y-1"><Label>{t("premium")}</Label><Input dir="ltr" type="number" {...f("premium")} /></div>
          <div className="space-y-1"><Label>{t("priceUsd")}</Label><Input dir="ltr" type="number" step="0.01" {...f("price_usd")} /><p className="text-xs text-muted-foreground">{t("priceUsdHint")}</p></div>
          <div className="space-y-1"><Label>{t("fixedPrice")}</Label><Input dir="ltr" type="number" {...f("fixed_price")} /><p className="text-xs text-muted-foreground">{t("fixedPriceHint")}</p></div>
          <div className="space-y-1"><Label>{t("stock")}</Label><Input dir="ltr" type="number" {...f("stock")} /></div>
          <div className="space-y-1"><Label>{t("validity")}</Label>
            <select className="w-full rounded-md border border-input bg-background p-2 text-sm" {...f("validity")}>
              <option value="">—</option>
              {Object.entries(VALIDITY).map(([k, v]) => <option key={k} value={k}>{v[lang]}</option>)}
            </select>
          </div>
          <div className="space-y-1"><Label>{t("digitalDelivery")}</Label>
            <select className="w-full rounded-md border border-input bg-background p-2 text-sm" {...f("delivery_method")}>
              <option value="">—</option>
              {Object.entries(DELIVERY).map(([k, v]) => <option key={k} value={k}>{v[lang]}</option>)}
            </select>
            <p className="text-xs text-muted-foreground">{t("noSharedAccounts")}</p>
          </div>
          <div className="space-y-1"><Label>{t("restrictionsFa")}</Label><Textarea rows={2} {...f("restrictions_fa")} /></div>
          <div className="space-y-1"><Label>{t("restrictionsEn")}</Label><Textarea dir="ltr" rows={2} {...f("restrictions_en")} /></div>
          <div className="space-y-1"><Label>{t("refundFa")}</Label><Textarea rows={2} {...f("refund_fa")} /></div>
          <div className="space-y-1"><Label>{t("refundEn")}</Label><Textarea dir="ltr" rows={2} {...f("refund_en")} /></div>
          <div className="space-y-1 sm:col-span-2"><Label>{t("photo")}</Label><PhotoPicker value={form.image_url} onChange={(v) => setForm({ ...form, image_url: v })} /></div>
        </div>
        <div className="flex gap-2">
          <Button variant="gold" onClick={addProduct}><Plus className="size-4" />{editing ? t("save") : t("addProduct")}</Button>
          {editing && <Button variant="outline" onClick={() => { setEditing(null); setForm(emptyProduct); }}>{t("cancel")}</Button>}
        </div>
      </section>
    </div>
  );
}

const PROVIDERS = ["zarinpal", "sadad", "mellat", "saman", "parsian", "pasargad", "zibal", "idpay", "nextpay", "other"] as const;

function PaymentsAdmin() {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const { data: methods } = useQuery({ queryKey: ["adm-methods"], queryFn: async () => {
    const rows = (await supabase.from("payment_methods").select("*").order("sort")).data ?? [];
    const rank = { IRR: 0, USD: 1, CRYPTO: 2 } as Record<string, number>;
    return rows.sort((a, b) => (rank[a.currency] ?? 3) - (rank[b.currency] ?? 3) || a.sort - b.sort);
  } });
  const { data: gws } = useQuery({ queryKey: ["adm-gateways"], queryFn: async () => (await supabase.from("payment_gateways").select("*").order("created_at")).data ?? [] });
  const kycLevels = useKycLevels().filter((x) => x.active);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["adm-methods"] }); qc.invalidateQueries({ queryKey: ["adm-gateways"] }); };
  const [g, setG] = useState({ provider: "zarinpal", title: "", merchant_id: "", api_key: "", terminal_id: "", callback_url: "" });
  const [m, setM] = useState({ kind: "crypto", name_fa: "", name_en: "", asset: "USDT", network: "TRC20", wallet_address: "", instructions_fa: "", instructions_en: "", recipient_card: "", recipient_name: "" });

  const addMethod = async () => {
    if (!m.name_fa.trim() || !m.name_en.trim()) { toast.error(t("gwRequired")); return; }
    if (m.kind === "crypto" && !m.wallet_address.trim()) { toast.error(t("gwRequired")); return; }
    if(m.kind==='crypto'&&!validNetworkAsset(m.asset,m.network)) {toast.error(t('networkAssetInvalid'));return;}
    if(m.kind==='card'&&(!/^\d{16}$/.test(m.recipient_card.replace(/\s/g,''))||!m.recipient_name.trim())) {toast.error(t('networkAssetInvalid'));return;}
    const { error } = await supabase.from("payment_methods").insert({
      id: `${m.kind}-${Date.now().toString(36)}`,
      kind: m.kind,
      name_fa: m.name_fa.trim(),
      name_en: m.name_en.trim(),
      asset: m.kind === "crypto" ? m.asset : null,
      network: m.kind === "crypto" ? m.network : null,
      wallet_address: m.kind === "crypto" ? m.wallet_address.trim() : null,
      instructions_fa: m.instructions_fa.trim() || null,
      instructions_en: m.instructions_en.trim() || null,
      recipient_card: m.kind==='card'?m.recipient_card.replace(/\s/g,''):null,
      recipient_name: m.kind==='card'?m.recipient_name.trim():null,
      currency: m.kind === "crypto" ? "CRYPTO" : "IRR",
      enabled: false,
      sort: 50,
    });
    if (error) toast.error(t("genericError")); else { setM({ ...m, name_fa: "", name_en: "", wallet_address: "", instructions_fa: "" }); refresh(); }
  };
  const delMethod = async (id: string) => {
    if (!window.confirm(t("confirmDelete"))) return;
    const { error } = await supabase.from("payment_methods").delete().eq("id", id);
    if (error) toast.error(t("genericError")); else refresh();
  };

  const patchMethod = async (id: string, patch: { coming_soon?: boolean; requires_license?: boolean; enabled?: boolean; invest_enabled?: boolean; min_kyc_level?: number; instructions_fa?: string; instructions_en?: string; wallet_address?:string; recipient_card?:string; recipient_name?:string }) => {
    const { error } = await supabase.from("payment_methods").update(patch).eq("id", id);
    if (error) toast.error(t("genericError")); else refresh();
  };
  const addGw = async () => {
    if (!g.title.trim() || !g.merchant_id.trim()) { toast.error(t("gwRequired")); return; }
    const { error } = await supabase.from("payment_gateways").insert({ ...g, title: g.title.trim(), merchant_id: g.merchant_id.trim() });
    if (error) toast.error(t("genericError")); else { setG({ ...g, title: "", merchant_id: "", api_key: "", terminal_id: "", callback_url: "" }); refresh(); }
  };
  const patchGw = async (id: string, patch: { enabled?: boolean; sandbox?: boolean }) => {
    const { error } = await supabase.from("payment_gateways").update(patch).eq("id", id); if (error) toast.error(t("genericError")); else refresh();
  };
  const delGw = async (id: string) => {
    if (!window.confirm(t("confirmDelete"))) return;
    const { error } = await supabase.from("payment_gateways").delete().eq("id", id); if (error) toast.error(t("genericError")); else refresh();
  };

  return (
    <div className="mt-4 space-y-6">
      <CommerceSettingsAdmin/><InvestmentPaymentsAdmin/>
      <section className={`${card} space-y-3`}>
        <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-xs leading-6 text-muted-foreground">
          <p className="mb-1 font-bold text-primary">{t("guideTitle")}</p>
          <p>{t("guideKyc1")}</p><p>{t("guideKyc2")}</p><p>{t("guideKyc3")}</p>
          <p className="mt-2 font-bold text-primary">{t("guideDelivery")}</p>
          <p>{t("guidePickup")}</p><p>{t("guidePost")}</p>
        </div>
        <h2 className="font-bold">{t("paymentMethods")}</h2>
        <p className="text-xs leading-6 text-muted-foreground">{t("pmCatalogHint")}</p>
        {methods?.map((m, i) => (
          <div key={m.id} className="space-y-2 border-b border-border pb-3 last:border-0">
            {(i === 0 || methods[i - 1]?.currency !== m.currency) && <h3 className="pt-2 text-sm font-bold text-primary">{t(`cur_${m.currency}` as DictKey)}</h3>}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <b>{lang === "fa" ? m.name_fa : m.name_en}</b>{" "}
                <Badge variant="secondary">{t(`cur_${m.currency}` as DictKey)}</Badge>{" "}
                <Badge variant="outline">{t(`pmKind${m.kind === "crypto" ? "Crypto" : m.kind === "card" ? "Card" : "Gateway"}` as DictKey)}</Badge>
              </div>
              <div className="flex items-center gap-3">
                {!m.enabled && <label className="flex items-center gap-2 text-sm"><Switch checked={m.coming_soon} onCheckedChange={(v) => patchMethod(m.id, { coming_soon: v })} />{t("pmShowComingSoon")}</label>}
                <label className="flex items-center gap-2 text-sm"><Switch checked={m.requires_license} onCheckedChange={(v) => patchMethod(m.id, { requires_license: v })} />{t("pmNeedsLicense")}</label>
                <label className="flex items-center gap-2 text-sm"><Switch checked={m.enabled} onCheckedChange={(v) => patchMethod(m.id, { enabled: v })} />{t("enabled")}</label>
                <button onClick={() => delMethod(m.id)} aria-label={t("delete")}><Trash2 className="size-4 text-destructive" /></button>
              </div>
            </div>
            {m.wallet_address && (
              <p className="rounded-md border border-primary/30 bg-primary/5 p-2 text-xs" dir="ltr">
                <b>{m.asset}</b>{m.network ? ` (${m.network})` : ""}: <span className="break-all font-mono">{m.wallet_address}</span>
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground">{t("minKyc")}:</span>
              {kycLevels.map((x) => <Button key={x.level} size="sm" variant={m.min_kyc_level === x.level ? "gold" : "outline"} onClick={() => patchMethod(m.id, { min_kyc_level: x.level })}>{lang === "fa" ? x.name_fa : x.name_en}</Button>)}
            </div>
            <Textarea rows={2} placeholder={t("instructionsFa")} defaultValue={m.instructions_fa ?? ""} onBlur={(e) => e.target.value !== (m.instructions_fa ?? "") && patchMethod(m.id, { instructions_fa: e.target.value })} />
            <Textarea rows={2} placeholder={t('instructionsEn')} defaultValue={m.instructions_en??''} onBlur={e=>patchMethod(m.id,{instructions_en:e.target.value})}/>
            {m.kind==='card'&&<><Input aria-label={t('recipientCard')} defaultValue={m.recipient_card??''} onBlur={e=>patchMethod(m.id,{recipient_card:e.target.value})}/><Input aria-label={t('recipientName')} defaultValue={m.recipient_name??''} onBlur={e=>patchMethod(m.id,{recipient_name:e.target.value})}/></>}
            {m.kind==='crypto'&&<Input aria-label={t('pmWallet')} dir="ltr" defaultValue={m.wallet_address??''} onBlur={e=>patchMethod(m.id,{wallet_address:e.target.value})}/>}
            <label className="flex items-center gap-2 text-sm"><Switch checked={m.invest_enabled} onCheckedChange={v=>patchMethod(m.id,{invest_enabled:v})}/>{t('investPayment')}</label>
            {m.currency === "CRYPTO" && <p className="text-xs text-destructive">{t("cryptoLegal")}</p>}
          </div>
        ))}
      </section>

      <section className={`${card} space-y-3`}>
        <h2 className="font-bold">{t("pmAddMethod")}</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="space-y-1"><Label>{t("pmKind")}</Label>
            <select className="w-full rounded-md border border-input bg-background p-2 text-sm" value={m.kind} onChange={(e) => setM({ ...m, kind: e.target.value })}>
              <option value="crypto">{t("pmKindCrypto")}</option>
              <option value="card">{t("pmKindCard")}</option>
              <option value="gateway">{t("pmKindGateway")}</option>
            </select>
          </div>
          <div className="space-y-1"><Label>{t("pmNameFa")}</Label><Input value={m.name_fa} onChange={(e) => setM({ ...m, name_fa: e.target.value })} /></div>
          <div className="space-y-1"><Label>{t("pmNameEn")}</Label><Input dir="ltr" value={m.name_en} onChange={(e) => setM({ ...m, name_en: e.target.value })} /></div>
          {m.kind === "crypto" && (
            <>
              <div className="space-y-1"><Label>{t("pmAsset")}</Label>
                <select className="w-full rounded-md border border-input bg-background p-2 text-sm" dir="ltr" value={m.asset} onChange={(e) => setM({ ...m, asset: e.target.value })}>
                  {["USDT", "USDC", "EURT", "BTC", "TRX", "XRP", "ETH", "BNB", "SOL"].map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
              <div className="space-y-1"><Label>{t("pmNetwork")}</Label>
                <select className="w-full rounded-md border border-input bg-background p-2 text-sm" dir="ltr" value={m.network} onChange={(e) => setM({ ...m, network: e.target.value })}>
                  {["TRC20", "ERC20", "BEP20", "Polygon", "Bitcoin", "XRP", "Solana"].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div className="space-y-1 sm:col-span-2"><Label>{t("pmWallet")}</Label><Input dir="ltr" autoComplete="off" value={m.wallet_address} onChange={(e) => setM({ ...m, wallet_address: e.target.value })} /></div>
            </>
          )}
          <div className="space-y-1 sm:col-span-2"><Label>{t("instructionsFa")}</Label><Textarea rows={2} value={m.instructions_fa} onChange={(e) => setM({ ...m, instructions_fa: e.target.value })} /></div>
          <div className="space-y-1 sm:col-span-2"><Label>{t('instructionsEn')}</Label><Textarea value={m.instructions_en} onChange={e=>setM({...m,instructions_en:e.target.value})}/></div>
          {m.kind==='card'&&<><label>{t('recipientCard')}<Input dir="ltr" value={m.recipient_card} onChange={e=>setM({...m,recipient_card:e.target.value})}/></label><label>{t('recipientName')}<Input value={m.recipient_name} onChange={e=>setM({...m,recipient_name:e.target.value})}/></label></>}
        </div>
        <Button variant="gold" onClick={addMethod}><Plus className="size-4" />{t("pmAddMethod")}</Button>
      </section>

      <section className={`${card} space-y-3`}>
        <h2 className="font-bold">{t("gateways")}</h2>
        <p className="text-xs text-muted-foreground">{t("gatewaysHelp")}</p>
        {gws?.map((x) => (
          <div key={x.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3 text-sm">
            <div><b>{x.title}</b> <span className="text-muted-foreground" dir="ltr">({x.provider} · {x.merchant_id?.slice(0, 4)}••••)</span></div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1"><Switch checked={x.sandbox} onCheckedChange={(v) => patchGw(x.id, { sandbox: v })} />{t("testMode")}</label>
              <label className="flex items-center gap-1"><Switch checked={x.enabled} onCheckedChange={(v) => patchGw(x.id, { enabled: v })} />{t("enabled")}</label>
              <button onClick={() => delGw(x.id)} aria-label={t("delete")}><Trash2 className="size-4 text-destructive" /></button>
            </div>
          </div>
        ))}
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="space-y-1"><Label>{t("gwProvider")}</Label>
            <select className="w-full rounded-md border border-input bg-background p-2 text-sm" value={g.provider} onChange={(e) => setG({ ...g, provider: e.target.value })}>
              {PROVIDERS.map((p) => <option key={p} value={p}>{t(`gw_${p}` as DictKey)}</option>)}
            </select>
          </div>
          <div className="space-y-1"><Label>{t("gwTitle")}</Label><Input value={g.title} onChange={(e) => setG({ ...g, title: e.target.value })} /></div>
          <div className="space-y-1"><Label>{t("gwMerchant")}</Label><Input dir="ltr" autoComplete="off" value={g.merchant_id} onChange={(e) => setG({ ...g, merchant_id: e.target.value })} /></div>
          <div className="space-y-1"><Label>{t("gwApiKey")}</Label><Input dir="ltr" type="password" autoComplete="new-password" value={g.api_key} onChange={(e) => setG({ ...g, api_key: e.target.value })} /></div>
          <div className="space-y-1"><Label>{t("gwTerminal")}</Label><Input dir="ltr" value={g.terminal_id} onChange={(e) => setG({ ...g, terminal_id: e.target.value })} /></div>
          <div className="space-y-1"><Label>{t("gwCallback")}</Label><Input dir="ltr" placeholder="https://" value={g.callback_url} onChange={(e) => setG({ ...g, callback_url: e.target.value })} /></div>
        </div>
        <Button variant="gold" onClick={addGw}><Plus className="size-4" />{t("addGateway")}</Button>
      </section>
    </div>
  );
}

function DeliveryAdmin() {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["zones"], queryFn: async () => (await supabase.from("delivery_zones").select("*").order("sort")).data ?? [] });
  const patch = async (province: string, k: "capital_min" | "capital_max" | "other_min" | "other_max", v: string) => {
    const n = Math.floor(Number(v)); if (!(n >= 1 && n <= 60)) return;
    const { error } = await supabase.from("delivery_zones").update({ [k]: n } as { capital_min?: number }).eq("province", province);
    if (error) toast.error(t("genericError")); else qc.invalidateQueries({ queryKey: ["zones"] });
  };
  return (
    <div className={`${card} mt-4 overflow-x-auto`}>
      <p className="mb-3 text-sm text-muted-foreground">{t("deliveryHelp")}</p>
      <table className="w-full text-sm">
        <thead><tr className="text-muted-foreground"><th className="p-1 text-start">{t("province")}</th><th>{t("capitalDays")}</th><th>{t("otherDays")}</th></tr></thead>
        <tbody>
          {data?.map((z) => (
            <tr key={z.province} className="border-t border-border">
              <td className="p-1">{z.province}</td>
              {(["capital", "other"] as const).map((k) => (
                <td key={k} className="p-1"><div className="flex items-center justify-center gap-1" dir="ltr">
                  <Input className="h-8 w-14" type="number" defaultValue={z[`${k}_min`]} onBlur={(e) => patch(z.province, `${k}_min`, e.target.value)} />–
                  <Input className="h-8 w-14" type="number" defaultValue={z[`${k}_max`]} onBlur={(e) => patch(z.province, `${k}_max`, e.target.value)} />
                </div></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <span className="sr-only">{lang}</span>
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
