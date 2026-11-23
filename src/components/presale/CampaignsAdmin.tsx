import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { ChevronDown, ChevronUp, Copy, Download, ExternalLink, FlaskConical, Plus, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { FileUploadButton } from "@/components/FileUploadButton";
import { useSiteFileSrc } from "@/lib/uploads";
import { supabase } from "@/integrations/supabase/client";
import type { TablesUpdate } from "@/integrations/supabase/types";
import { formatDate, useI18n, type DictKey } from "@/lib/i18n";
import { geoRulesQuery, isCountryCode, tokensAdminQuery } from "@/lib/launch";
import { countryName, countrySaleAllowed, tokenSlug } from "@/lib/tokens";
import {
  SALE_STATUSES, adminActions, campaignsAdminQuery, countriesAdminQuery, datesEditable, downloadCsv, faqsAdminQuery, fromLocalInput,
  isCurrency, isSlug, slugify, termsEditable, toLocalInput, type Campaign,
} from "@/lib/presale";
import { ConfirmAction, Field, StatusBadge, card, noteArg, optPositive, sel, useKycLevels, usePresaleRun } from "./shared";
import { PhasesEditor } from "./PhasesEditor";

type CampaignRow = Campaign & { tokens: { symbol: string; name: string } | null };

export function CampaignsAdmin() {
  const { t, lang } = useI18n();
  const { data: rows = [] } = useQuery(campaignsAdminQuery);
  const [q, setQ] = useState(""); const [st, setSt] = useState("all"); const [tok, setTok] = useState("all");
  const [open, setOpen] = useState<string | null>(null);
  const list = useMemo(() => (rows as CampaignRow[]).filter((c) =>
    (st === "all" || c.status === st) && (tok === "all" || c.token_id === tok) &&
    (!q.trim() || [c.title_en, c.title_fa, c.slug, c.tokens?.symbol].some((v) => v?.toLowerCase().includes(q.trim().toLowerCase())))), [rows, q, st, tok]);
  const { data: tokens = [] } = useQuery(tokensAdminQuery);
  const exportCsv = () => downloadCsv(`campaigns-${new Date().toISOString().slice(0, 10)}.csv`, list.map((c) => ({
    id: c.id, token: c.tokens?.symbol, slug: c.slug, title_en: c.title_en, title_fa: c.title_fa, status: c.status, visible: c.visible, sandbox: c.sandbox,
    starts_at: c.starts_at, ends_at: c.ends_at, price_currency: c.price_currency, total_allocation: c.total_allocation, per_user_max: c.per_user_max,
    kyc_required: c.kyc_required, min_kyc_level: c.min_kyc_level, approved_at: c.approved_at, created_at: c.created_at,
  })));
  return (
    <div className="space-y-4">
      <NewCampaign onCreated={setOpen} />
      <section className={card}>
        <div className="flex flex-wrap items-end gap-2">
          <Field label={t("search")} htmlFor="camp-q" className="min-w-48 flex-1"><Input id="camp-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("slSearchCampaigns")} /></Field>
          <Field label={t("status")} htmlFor="camp-st"><select id="camp-st" className={sel} value={st} onChange={(e) => setSt(e.target.value)}><option value="all">{t("slAll")}</option>{SALE_STATUSES.map((s) => <option key={s} value={s}>{t(`slSt_${s}` as DictKey)}</option>)}</select></Field>
          <Field label={t("slToken")} htmlFor="camp-tok"><select id="camp-tok" className={sel} value={tok} onChange={(e) => setTok(e.target.value)}><option value="all">{t("slAll")}</option>{tokens.map((x) => <option key={x.id} value={x.id}>{x.symbol}</option>)}</select></Field>
          <Button variant="outline" onClick={exportCsv} disabled={!list.length}><Download />{t("slExport")}</Button>
        </div>
        {list.length === 0 && <p className="text-sm text-muted-foreground">{t("slNoCampaigns")}</p>}
        <ul className="space-y-3">
          {list.map((c) => (
            <li key={c.id} className="rounded-lg border border-border">
              <div className="flex flex-wrap items-center gap-2 p-3">
                <button type="button" className="flex min-w-0 flex-1 basis-full items-center gap-2 text-start sm:basis-auto" onClick={() => setOpen(open === c.id ? null : c.id)} aria-expanded={open === c.id}>
                  {open === c.id ? <ChevronUp className="size-4 shrink-0" /> : <ChevronDown className="size-4 shrink-0" />}
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-semibold">{lang === "fa" ? c.title_fa || c.title_en : c.title_en}</span>
                    <span dir="ltr" className="truncate font-mono text-xs text-muted-foreground">{c.tokens?.symbol}/{c.slug}</span>
                  </span>
                </button>
                {c.sandbox && <Badge variant="secondary"><FlaskConical className="size-3" />{t("slSandbox")}</Badge>}
                {c.visible && <Badge variant="outline">{t("slPublished")}</Badge>}
                <StatusBadge status={c.status} />
                {c.starts_at && <span className="text-xs text-muted-foreground">{formatDate(c.starts_at, lang)}</span>}
              </div>
              {open === c.id && <CampaignDetail c={c} />}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function NewCampaign({ onCreated }: { onCreated: (id: string) => void }) {
  const { t } = useI18n();
  const run = usePresaleRun();
  const { data: tokens = [] } = useQuery(tokensAdminQuery);
  const [token, setToken] = useState(""); const [title, setTitle] = useState(""); const [slug, setSlug] = useState(""); const [sandbox, setSandbox] = useState(false);
  const add = async () => {
    const s = slug || slugify(title);
    if (!token || !title.trim() || !isSlug(s)) { toast.error(t("slInvalidCampaign")); return; }
    let id = "";
    const ok = await run(async () => {
      const r = await supabase.from("presale_campaigns").insert({ token_id: token, title_en: title.trim(), slug: s, sandbox }).select("id").single();
      id = r.data?.id ?? ""; return r;
    });
    if (ok) { setTitle(""); setSlug(""); setSandbox(false); if (id) onCreated(id); }
  };
  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">{t("slNewCampaign")}</h2>
      <div className="grid gap-2 sm:grid-cols-[10rem_1fr_1fr_auto_auto] sm:items-end">
        <Field label={t("slToken")} htmlFor="nc-token"><select id="nc-token" className={`${sel} w-full`} value={token} onChange={(e) => setToken(e.target.value)}><option value="">—</option>{tokens.map((x) => <option key={x.id} value={x.id}>{x.symbol} · {x.name}</option>)}</select></Field>
        <Field label={t("slTitleEn")} htmlFor="nc-title"><Input id="nc-title" dir="ltr" value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field label={t("slSlug")} htmlFor="nc-slug"><Input id="nc-slug" dir="ltr" value={slug} placeholder={slugify(title) || "seed-round"} onChange={(e) => setSlug(slugify(e.target.value))} /></Field>
        <label className="flex h-9 items-center gap-2 text-sm"><Switch checked={sandbox} onCheckedChange={setSandbox} aria-label={t("slSandbox")} />{t("slSandbox")}</label>
        <Button variant="gold" onClick={add}><Plus />{t("slCreate")}</Button>
      </div>
      <p className="text-xs text-muted-foreground">{t("slSandboxHint")}</p>
    </section>
  );
}

function CampaignDetail({ c }: { c: CampaignRow }) {
  const { t } = useI18n();
  const run = usePresaleRun();
  const setStatus = (status: string) => (note: string) => run(() => supabase.rpc("presale_set_status", { _target: "campaign", _id: c.id, _status: status, ...noteArg(note) }));
  const symbol = c.tokens?.symbol ?? "";
  return (
    <div className="space-y-5 border-t border-border p-3">
      <div className="flex flex-wrap gap-2">
        {adminActions(c.status).map((s) => (
          <ConfirmAction key={s} withNote destructive={s === "cancelled"} title={`${t("slMoveTo")} ${t(`slSt_${s}` as DictKey)}`}
            description={t(`slActHint_${s}` as DictKey)} onConfirm={setStatus(s)}
            trigger={<Button size="sm" variant={s === "cancelled" ? "destructive" : "outline"}>{t(`slAct_${s}` as DictKey)}</Button>} />
        ))}
        <Button size="sm" variant="outline" asChild><Link to="/presale/$symbol/$campaign" params={{ symbol: tokenSlug(symbol), campaign: c.slug }} target="_blank"><ExternalLink />{t("slPreview")}</Link></Button>
        <ConfirmAction title={t("slDuplicate")} description={t("slDuplicateHint")} onConfirm={() => run(() => supabase.rpc("presale_duplicate_campaign", { _id: c.id }))}
          trigger={<Button size="sm" variant="outline"><Copy />{t("slDuplicate")}</Button>} />
        {c.status === "draft" && (
          <ConfirmAction destructive title={t("delete")} description={t("slDeleteHint")} onConfirm={() => run(() => supabase.from("presale_campaigns").delete().eq("id", c.id))}
            trigger={<Button size="sm" variant="ghost"><Trash2 />{t("delete")}</Button>} />
        )}
      </div>
      {!termsEditable(c.status) && <p className="rounded-md border border-dashed border-border p-2 text-xs text-muted-foreground">{t("slLockedHint")}</p>}
      <CampaignForm c={c} />
      <CountriesEditor c={c} />
      <PhasesEditor campaign={c} />
      <FaqEditor campaignId={c.id} />
    </div>
  );
}

function CampaignForm({ c }: { c: CampaignRow }) {
  const { t } = useI18n();
  const run = usePresaleRun();
  const levels = useKycLevels();
  const init = () => ({
    title_fa: c.title_fa, title_en: c.title_en, slug: c.slug, summary_fa: c.summary_fa ?? "", summary_en: c.summary_en ?? "",
    description_fa: c.description_fa ?? "", description_en: c.description_en ?? "", terms_fa: c.terms_fa ?? "", terms_en: c.terms_en ?? "",
    disclosure_fa: c.disclosure_fa ?? "", disclosure_en: c.disclosure_en ?? "", eligibility_fa: c.eligibility_fa ?? "", eligibility_en: c.eligibility_en ?? "",
    starts_at: toLocalInput(c.starts_at), ends_at: toLocalInput(c.ends_at), price_currency: c.price_currency,
    total_allocation: c.total_allocation?.toString() ?? "", per_user_max: c.per_user_max?.toString() ?? "",
    kyc_required: c.kyc_required, min_kyc_level: c.min_kyc_level, admin_notes: c.admin_notes ?? "", sort: String(c.sort),
  });
  const [d, setD] = useState(init);
  const locked = !termsEditable(c.status), datesLocked = !datesEditable(c.status);
  const set = (k: keyof ReturnType<typeof init>) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setD({ ...d, [k]: e.target.value });
  const save = async () => {
    const cap = optPositive(d.total_allocation), per = optPositive(d.per_user_max);
    const cur = d.price_currency.trim().toUpperCase();
    if (!d.title_en.trim() || !isSlug(d.slug) || cap === undefined || per === undefined || !isCurrency(cur) || !/^-?\d+$/.test(d.sort)) { toast.error(t("slInvalidCampaign")); return; }
    const s = fromLocalInput(d.starts_at), e = fromLocalInput(d.ends_at);
    if (s && e && new Date(e) <= new Date(s)) { toast.error(t("slInvalidDates")); return; }
    const n = (v: string) => v.trim() || null;
    const patch: TablesUpdate<"presale_campaigns"> = {
      title_fa: d.title_fa.trim(), title_en: d.title_en.trim(), slug: d.slug, summary_fa: n(d.summary_fa), summary_en: n(d.summary_en),
      description_fa: n(d.description_fa), description_en: n(d.description_en), admin_notes: n(d.admin_notes), sort: Number(d.sort),
    };
    if (!datesLocked) Object.assign(patch, { starts_at: s, ends_at: e });
    if (!locked) Object.assign(patch, {
      terms_fa: n(d.terms_fa), terms_en: n(d.terms_en), disclosure_fa: n(d.disclosure_fa), disclosure_en: n(d.disclosure_en),
      eligibility_fa: n(d.eligibility_fa), eligibility_en: n(d.eligibility_en), price_currency: cur, total_allocation: cap, per_user_max: per,
      kyc_required: d.kyc_required, min_kyc_level: Number(d.min_kyc_level),
    });
    await run(() => supabase.from("presale_campaigns").update(patch).eq("id", c.id));
  };
  const patchNow = (p: TablesUpdate<"presale_campaigns">) => run(() => supabase.from("presale_campaigns").update(p).eq("id", c.id));
  const id = (k: string) => `cf-${c.id}-${k}`;
  const area = (k: "summary" | "description" | "terms" | "disclosure" | "eligibility", disabled = false) => (
    <>
      <Field label={t(`slF_${k}` as DictKey) + " (FA)"} htmlFor={id(`${k}fa`)}><Textarea id={id(`${k}fa`)} dir="rtl" disabled={disabled} value={d[`${k}_fa`]} onChange={set(`${k}_fa`)} /></Field>
      <Field label={t(`slF_${k}` as DictKey) + " (EN)"} htmlFor={id(`${k}en`)}><Textarea id={id(`${k}en`)} dir="ltr" disabled={disabled} value={d[`${k}_en`]} onChange={set(`${k}_en`)} /></Field>
    </>
  );
  return (
    <section className="space-y-3">
      <h3 className="font-semibold">{t("slCampaignDetails")}</h3>
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <label className="flex items-center gap-2"><Switch checked={c.visible} disabled={c.sandbox} onCheckedChange={(v) => patchNow({ visible: v })} aria-label={t("slPublished")} />{t("slPublishToggle")}</label>
        {c.sandbox && <span className="text-xs text-muted-foreground">{t("slSandboxNever")}</span>}
        <div className="flex flex-wrap items-center gap-2">
          {c.image_url && <AdminFileImage url={c.image_url} />}
          <FileUploadButton kind="logo" folder="presale" label={t("slUploadImage")} onUploaded={(url) => { void patchNow({ image_url: url }); }} />
          {c.image_url && <Button size="sm" variant="ghost" onClick={() => patchNow({ image_url: null })}><X />{t("reset")}</Button>}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={`${t("slTitle")} (FA)`} htmlFor={id("tfa")}><Input id={id("tfa")} dir="rtl" value={d.title_fa} onChange={set("title_fa")} /></Field>
        <Field label={`${t("slTitle")} (EN)`} htmlFor={id("ten")}><Input id={id("ten")} dir="ltr" value={d.title_en} onChange={set("title_en")} /></Field>
        <Field label={t("slSlug")} htmlFor={id("slug")} hint={t("slSlugHint")}><Input id={id("slug")} dir="ltr" value={d.slug} onChange={(e) => setD({ ...d, slug: slugify(e.target.value) })} /></Field>
        <Field label={t("slSort")} htmlFor={id("sort")}><Input id={id("sort")} dir="ltr" inputMode="numeric" value={d.sort} onChange={set("sort")} /></Field>
        <Field label={t("slStartsAt")} htmlFor={id("s")}><Input id={id("s")} type="datetime-local" disabled={datesLocked} value={d.starts_at} onChange={set("starts_at")} /></Field>
        <Field label={t("slEndsAt")} htmlFor={id("e")}><Input id={id("e")} type="datetime-local" disabled={datesLocked} value={d.ends_at} onChange={set("ends_at")} /></Field>
        <Field label={t("slPriceCurrency")} htmlFor={id("cur")} hint={t("slPriceCurrencyHint")}><Input id={id("cur")} dir="ltr" disabled={locked} value={d.price_currency} onChange={(e) => setD({ ...d, price_currency: e.target.value.toUpperCase() })} /></Field>
        <Field label={t("slTotalAllocation")} htmlFor={id("cap")} hint={t("slOptional")}><Input id={id("cap")} dir="ltr" inputMode="decimal" disabled={locked} value={d.total_allocation} onChange={set("total_allocation")} /></Field>
        <Field label={t("slPerUserMax")} htmlFor={id("per")} hint={t("slOptional")}><Input id={id("per")} dir="ltr" inputMode="decimal" disabled={locked} value={d.per_user_max} onChange={set("per_user_max")} /></Field>
        <Field label={t("slMinKyc")} htmlFor={id("kyc")}>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm"><Switch checked={d.kyc_required} disabled={locked} onCheckedChange={(v) => setD({ ...d, kyc_required: v })} aria-label={t("slKycRequired")} />{t("slKycRequired")}</label>
            <select id={id("kyc")} className={sel} disabled={locked || !d.kyc_required} value={d.min_kyc_level} onChange={(e) => setD({ ...d, min_kyc_level: Number(e.target.value) })}>
              {levels.map((l) => <option key={l.level} value={l.level}>{l.level} · {l.name_en}</option>)}
            </select>
          </div>
        </Field>
        {area("summary")}
        {area("description")}
        {area("eligibility", locked)}
        {area("terms", locked)}
        {area("disclosure", locked)}
        <Field label={t("slAdminNotes")} htmlFor={id("notes")} hint={t("slAdminNotesHint")} className="sm:col-span-2"><Textarea id={id("notes")} value={d.admin_notes} onChange={set("admin_notes")} /></Field>
      </div>
      <div className="flex gap-2"><Button variant="gold" onClick={save}>{t("save")}</Button><Button variant="ghost" onClick={() => setD(init())}>{t("reset")}</Button></div>
    </section>
  );
}

function CountriesEditor({ c }: { c: CampaignRow }) {
  const { t, lang } = useI18n();
  const run = usePresaleRun();
  const { data: codes = [] } = useQuery(countriesAdminQuery(c.id));
  const { data: rules = [] } = useQuery(geoRulesQuery);
  const [cc, setCc] = useState("");
  const locked = !termsEditable(c.status);
  const rule = (code: string) => rules.find((r) => r.country_code === code);
  const add = async () => {
    const list = cc.toUpperCase().split(/[\s,]+/).filter(Boolean);
    if (!list.length || !list.every(isCountryCode)) { toast.error(t("lcCountryInvalid")); return; }
    if (await run(() => supabase.from("presale_campaign_countries").upsert(list.map((country_code) => ({ campaign_id: c.id, country_code })), { onConflict: "campaign_id,country_code", ignoreDuplicates: true }))) setCc("");
  };
  return (
    <section className="space-y-2">
      <h3 className="font-semibold">{t("slCountries")}</h3>
      <p className="text-xs text-muted-foreground">{t("slCountriesHint")}</p>
      {codes.length === 0 && <p className="text-sm text-muted-foreground">{t("slNoCountries")}</p>}
      <ul className="flex flex-wrap gap-2">
        {codes.map((code) => {
          const r = rule(code); const legal = r ? countrySaleAllowed(r) && r.sale_enabled : false;
          return (
            <li key={code} className="flex items-center gap-1 rounded-full border border-border px-2 py-1 text-xs">
              <span dir="ltr" className="font-mono font-bold">{code}</span><span>{countryName(code, lang)}</span>
              <Badge variant={legal ? "default" : "outline"} className="text-[0.65rem]">{legal ? t("lcGeoSaleOn") : t("slLegalPending")}</Badge>
              {!locked && <button type="button" aria-label={`${t("delete")} ${code}`} onClick={() => run(() => supabase.from("presale_campaign_countries").delete().eq("campaign_id", c.id).eq("country_code", code))}><X className="size-3" /></button>}
            </li>
          );
        })}
      </ul>
      {!locked && (
        <div className="flex gap-2">
          <Input dir="ltr" className="max-w-xs" value={cc} onChange={(e) => setCc(e.target.value.toUpperCase())} placeholder="DE, AE, TR" aria-label={t("slAddCountries")} />
          <Button variant="outline" onClick={add}><Plus />{t("slAddCountries")}</Button>
        </div>
      )}
    </section>
  );
}

function FaqEditor({ campaignId }: { campaignId: string }) {
  const { t } = useI18n();
  const run = usePresaleRun();
  const { data: faqs = [] } = useQuery(faqsAdminQuery(campaignId));
  const [qEn, setQEn] = useState("");
  const add = async () => {
    if (!qEn.trim()) { toast.error(t("slInvalidFaq")); return; }
    if (await run(() => supabase.from("presale_campaign_faqs").insert({ campaign_id: campaignId, question_en: qEn.trim(), sort: faqs.length + 1 }))) setQEn("");
  };
  const patch = (id: string, p: TablesUpdate<"presale_campaign_faqs">) => run(() => supabase.from("presale_campaign_faqs").update(p).eq("id", id));
  return (
    <section className="space-y-2">
      <h3 className="font-semibold">{t("slFaq")}</h3>
      {faqs.map((f) => (
        <div key={f.id} className="grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-2">
          <Input dir="rtl" defaultValue={f.question_fa} placeholder={`${t("slQuestion")} (FA)`} aria-label={`${t("slQuestion")} (FA)`} onBlur={(e) => e.target.value !== f.question_fa && patch(f.id, { question_fa: e.target.value })} />
          <Input dir="ltr" defaultValue={f.question_en} placeholder={`${t("slQuestion")} (EN)`} aria-label={`${t("slQuestion")} (EN)`} onBlur={(e) => e.target.value.trim() && e.target.value !== f.question_en && patch(f.id, { question_en: e.target.value.trim() })} />
          <Textarea dir="rtl" defaultValue={f.answer_fa ?? ""} placeholder={`${t("slAnswer")} (FA)`} aria-label={`${t("slAnswer")} (FA)`} onBlur={(e) => e.target.value !== (f.answer_fa ?? "") && patch(f.id, { answer_fa: e.target.value || null })} />
          <Textarea dir="ltr" defaultValue={f.answer_en ?? ""} placeholder={`${t("slAnswer")} (EN)`} aria-label={`${t("slAnswer")} (EN)`} onBlur={(e) => e.target.value !== (f.answer_en ?? "") && patch(f.id, { answer_en: e.target.value || null })} />
          <div className="flex items-center gap-3 text-sm sm:col-span-2">
            <label className="flex items-center gap-2"><Switch checked={f.visible} onCheckedChange={(v) => patch(f.id, { visible: v })} aria-label={t("lcVisible")} />{t("lcVisible")}</label>
            <Input dir="ltr" className="w-20" inputMode="numeric" defaultValue={f.sort} aria-label={t("slSort")} onBlur={(e) => /^-?\d+$/.test(e.target.value) && Number(e.target.value) !== f.sort && patch(f.id, { sort: Number(e.target.value) })} />
            <ConfirmAction destructive title={t("delete")} onConfirm={() => run(() => supabase.from("presale_campaign_faqs").delete().eq("id", f.id))} trigger={<Button size="sm" variant="ghost" className="ms-auto"><Trash2 />{t("delete")}</Button>} />
          </div>
        </div>
      ))}
      <div className="flex gap-2">
        <Input dir="ltr" value={qEn} onChange={(e) => setQEn(e.target.value)} placeholder={`${t("slQuestion")} (EN)`} aria-label={t("slAddFaq")} />
        <Button variant="outline" onClick={add}><Plus />{t("slAddFaq")}</Button>
      </div>
    </section>
  );
}

/** Campaign image preview; signed for admins so unpublished or test campaigns still show it. */
function AdminFileImage({ url }: { url: string }) {
  const src = useSiteFileSrc(url);
  return src ? <img src={src} alt="" className="size-10 rounded-md object-cover" /> : null;
}
