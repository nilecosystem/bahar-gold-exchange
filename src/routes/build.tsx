import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Boxes, Code2, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { formatMoney, useI18n } from "@/lib/i18n";
import { CommercePrice, Consultation } from '@/components/CommercePrice';

export const Route = createFileRoute("/build")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Token, Platform & Crypto Software Development | NileEcosystem.com" },
      { name: "description", content: "Order a custom token, NFT, exchange, wallet or trading bot build with clear starting prices and an online order form." },
      { property: "og:title", content: "Token, Platform & Crypto Software Development | NileEcosystem.com" },
      { property: "og:description", content: "Order a custom token, NFT, exchange, wallet or trading bot build with clear starting prices and an online order form." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BuildPage,
});

const icons = { token: Boxes, platform: Wallet, software: Code2 } as const;

function BuildPage() {
  const { t, lang } = useI18n();
  const { user } = useUser();
  const qc = useQueryClient();
  const [sel, setSel] = useState("");
  const [f, setF] = useState({ details: "", network: "", budget: "", contact: "" });
  const [busy, setBusy] = useState(false);
  const { data: rate = 0 } = useQuery({ queryKey: ["usd-rate"], queryFn: async () => Number((await supabase.from("market").select("usd_rate").eq("id", 1).single()).data?.usd_rate ?? 0) });
  const { data: services = [] } = useQuery({ queryKey: ["dev-services"], queryFn: async () => (await supabase.from("dev_services").select("*").eq("active", true).order("sort")).data ?? [] });
  const { data: mine = [] } = useQuery({ queryKey: ["dev-requests", user?.id], enabled: !!user, queryFn: async () => (await supabase.from("dev_requests").select("id,service_id,status,quote_usd,admin_note,created_at").order("created_at", { ascending: false })).data ?? [] });
  const name = (id: string) => { const s = services.find((x) => x.id === id); return s ? (lang === "fa" ? s.name_fa : s.name_en) : id; };

  const submit = async () => {
    if (f.details.trim().length < 10 || f.contact.trim().length < 5) return void toast.error(t("bdInvalid"));
    setBusy(true);
    const { error } = await supabase.from("dev_requests").insert({ service_id: sel, details: f.details.trim().slice(0, 4000), network: f.network.trim().slice(0, 100) || null, budget_usd: Number(f.budget) || null, contact: f.contact.trim().slice(0, 200) });
    setBusy(false);
    if (error) return void toast.error(error.message);
    toast.success(t("bdSent")); setF({ details: "", network: "", budget: "", contact: "" }); setSel("");
    qc.invalidateQueries({ queryKey: ["dev-requests"] });
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-gold-gradient text-3xl font-extrabold">{t("bdTitle")}</h1>
      <p className="mt-2 text-sm leading-7 text-muted-foreground">{t("bdSub")}</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
        {services.map((s) => { const Icon = icons[s.kind as keyof typeof icons] ?? Code2; return (
          <div key={s.id} className={`rounded-xl border bg-card/85 p-4 text-start backdrop-blur ${sel === s.id ? "border-primary" : "border-border"}`}>
            <Icon className="size-7 text-primary" />
            <p className="mt-2 font-bold">{lang === "fa" ? s.name_fa : s.name_en}</p>
            <p className="mt-1 text-sm text-muted-foreground">{lang === "fa" ? s.description_fa : s.description_en}</p>
            {s.price_from_usd != null && <CommercePrice usd={Number(s.price_from_usd)} toman={rate>0?Math.round(Number(s.price_from_usd)*(rate+20000)):undefined}/>}
            {s.eta_days && <p className="text-xs text-muted-foreground">{t("bdEta")}: {s.eta_days} {t("days" as never)}</p>}
          <Button className="mt-3" variant="outline" onClick={()=>setSel(s.id)}>{t('bdSubmit')}</Button><Consultation/></div>
        ); })}
      </div>

      {sel && (
        <section className="mt-6 rounded-xl border border-primary/40 bg-card/85 p-5 backdrop-blur">
          <h2 className="font-bold">{t("bdFormTitle")}: {name(sel)}</h2>
          {!user ? (<div className="mt-3 text-sm"><p>{t("cbSignIn")}</p><Button className="mt-2" asChild><Link to="/auth">{t("signIn" as never)}</Link></Button></div>) : (
            <div className="mt-4 grid gap-3">
              <div><Label>{t("bdDetails")}</Label><Textarea rows={5} maxLength={4000} value={f.details} onChange={(e) => setF({ ...f, details: e.target.value })} /></div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div><Label>{t("bdNetwork")}</Label><Input maxLength={100} value={f.network} onChange={(e) => setF({ ...f, network: e.target.value })} placeholder="BSC / Ethereum / Tron" /></div>
                <div><Label>{t("bdBudget")}</Label><Input type="number" dir="ltr" value={f.budget} onChange={(e) => setF({ ...f, budget: e.target.value })} /></div>
                <div><Label>{t("bdContact")}</Label><Input maxLength={200} value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} placeholder="09… / @telegram" /></div>
              </div>
              <Button disabled={busy} onClick={submit}>{t("bdSubmit")}</Button>
            </div>
          )}
        </section>
      )}

      {mine.length > 0 && (
        <section className="mt-8">
          <h2 className="font-bold">{t("bdMine")}</h2>
          <ul className="mt-3 space-y-2">
            {mine.map((r) => (
              <li key={r.id} className="rounded-lg border border-border bg-card p-3 text-sm">
                <div className="flex justify-between"><span className="font-bold">{name(r.service_id)}</span><span className="text-primary">{t(`bdSt_${r.status}` as never)}</span></div>
                {r.quote_usd != null && <p className="mt-1">{t("bdQuote")}: <span dir="ltr">${Number(r.quote_usd).toLocaleString("en-US")}</span></p>}
                {r.admin_note && <p className="mt-1 text-muted-foreground">{r.admin_note}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="mt-6 text-xs text-muted-foreground">{t("bdNote")}</p>
    </main>
  );
}
