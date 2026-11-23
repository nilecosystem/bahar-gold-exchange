import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { DictKey, Lang } from "@/lib/i18n";
import type { PublicToken } from "@/lib/tokens";

type T = Database["public"]["Tables"];
export type Campaign = T["presale_campaigns"]["Row"];
export type Phase = T["presale_phases"]["Row"];
export type VestingSchedule = T["vesting_schedules"]["Row"];
export type PresaleOrder = T["presale_orders"]["Row"];
export type Allocation = T["presale_allocations"]["Row"];

/** Statuses shared by campaigns and phases (mirrors the database CHECK). */
export const SALE_STATUSES = ["draft", "scheduled", "pending_approval", "active", "paused", "sold_out", "completed", "cancelled", "archived"] as const;
export type SaleStatus = (typeof SALE_STATUSES)[number];

/** Mirrors public.presale_transition_ok(). */
export const TRANSITIONS: Record<SaleStatus, readonly SaleStatus[]> = {
  draft: ["pending_approval", "cancelled", "archived"],
  pending_approval: ["draft", "scheduled", "cancelled"],
  scheduled: ["active", "paused", "draft", "cancelled"],
  active: ["paused", "sold_out", "completed", "cancelled"],
  paused: ["active", "draft", "completed", "cancelled"],
  sold_out: ["completed"],
  completed: ["archived"],
  cancelled: ["archived"],
  archived: [],
};
export const canTransition = (from: string, to: string) => (TRANSITIONS[from as SaleStatus] ?? []).includes(to as SaleStatus);

/** Status buttons an admin may press directly. Approval (pending → scheduled) goes through the approvals queue; sold out is set by the system. */
export function adminActions(status: string): SaleStatus[] {
  return (TRANSITIONS[status as SaleStatus] ?? []).filter((s) => !(status === "pending_approval" && s === "scheduled") && s !== "sold_out");
}

/** Price, limits and eligibility stay editable only while a record is a draft (mirrors the guard triggers). */
export const termsEditable = (status: string) => status === "draft";
export const datesEditable = (status: string) => status === "draft" || status === "scheduled" || status === "paused";
export const methodsEditable = (status: string) => status === "draft" || status === "paused";

/** Mirrors public.presale_is_live(): open for orders right now. */
export function isLive(status: string, startsAt: string | null, endsAt: string | null, now = new Date()) {
  const s = startsAt ? new Date(startsAt) : null, e = endsAt ? new Date(endsAt) : null;
  const statusOk = status === "active" || (status === "scheduled" && !!s && s <= now);
  return statusOk && (!s || s <= now) && (!e || e > now);
}

/** What customers should read: a scheduled sale that reached its start shows as active; a running one past its end shows as ended. */
export function displayStatus(status: string, startsAt: string | null, endsAt: string | null, now = new Date()): SaleStatus | "ended" | "upcoming" {
  const e = endsAt ? new Date(endsAt) : null;
  if ((status === "active" || status === "scheduled" || status === "paused") && e && e <= now) return "ended";
  if (isLive(status, startsAt, endsAt, now)) return "active";
  if (status === "active" && startsAt && new Date(startsAt) > now) return "upcoming";
  return status as SaleStatus;
}

// ---------- exact decimal helpers (display only; the database recomputes every amount) ----------
const DEC = /^\d+(\.\d+)?$/;
type Dec = { int: bigint; scale: number };
export function toDecString(v: number | string | null | undefined) {
  if (v == null || v === "") return "";
  if (typeof v === "number") return v.toLocaleString("en-US", { useGrouping: false, maximumFractionDigits: 20 });
  return v.trim();
}
function parse(v: string): Dec | null {
  const s = v.trim();
  if (!DEC.test(s)) return null;
  const [i = "0", f = ""] = s.split(".");
  return { int: BigInt(i + f), scale: f.length };
}
function fmt(int: bigint, scale: number) {
  const s = int.toString().padStart(scale + 1, "0");
  if (!scale) return s;
  return `${s.slice(0, -scale)}.${s.slice(-scale)}`.replace(/0+$/, "").replace(/\.$/, "");
}
export const isDecimal = (v: string) => parse(v) !== null;
export function decimalPlaces(v: string) { return parse(v)?.scale ?? 0; }
export function mulDecimal(a: string, b: string) {
  const x = parse(a), y = parse(b);
  return x && y ? fmt(x.int * y.int, x.scale + y.scale) : null;
}
/** a ÷ b truncated to `decimals` places (never rounds up, so a quote never exceeds the amount). */
export function divDecimal(a: string, b: string, decimals: number) {
  const x = parse(a), y = parse(b);
  if (!x || !y || y.int === 0n) return null;
  return fmt((x.int * 10n ** BigInt(y.scale + decimals)) / (y.int * 10n ** BigInt(x.scale)), decimals);
}
export function cmpDecimal(a: string, b: string) {
  const x = parse(a), y = parse(b);
  if (!x || !y) return NaN;
  const s = Math.max(x.scale, y.scale);
  const l = x.int * 10n ** BigInt(s - x.scale), r = y.int * 10n ** BigInt(s - y.scale);
  return l === r ? 0 : l < r ? -1 : 1;
}
export function subDecimal(a: string, b: string) {
  const x = parse(a), y = parse(b);
  if (!x || !y) return null;
  const s = Math.max(x.scale, y.scale);
  const d = x.int * 10n ** BigInt(s - x.scale) - y.int * 10n ** BigInt(s - y.scale);
  return d <= 0n ? "0" : fmt(d, s);
}

export type QtyProblem = "invalid" | "decimals" | "min" | "max" | "remaining" | null;
/** Client-side mirror of the order checks so customers see problems before submitting. */
export function qtyProblem(qty: string, o: { decimals: number; min?: number | null | undefined; max?: number | null | undefined; remaining?: string | null | undefined }): QtyProblem {
  if (!isDecimal(qty) || cmpDecimal(qty, "0") <= 0) return "invalid";
  if (decimalPlaces(qty) > o.decimals) return "decimals";
  if (o.min != null && cmpDecimal(qty, toDecString(o.min)) < 0) return "min";
  if (o.max != null && cmpDecimal(qty, toDecString(o.max)) > 0) return "max";
  if (o.remaining != null && cmpDecimal(qty, o.remaining) > 0) return "remaining";
  return null;
}

export function formatAmount(v: number | string | null | undefined, lang: Lang, max = 8) {
  if (v == null || v === "") return "—";
  return new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US", { maximumFractionDigits: max }).format(Number(v));
}

export const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
export const isSlug = (s: string) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) && s.length <= 60;
export const isCurrency = (s: string) => /^[A-Z0-9]{2,10}$/.test(s);

/** A payment method can collect a phase price only in the same unit; nothing is converted or assumed pegged. */
export function methodMatchesCurrency(m: { asset: string | null; currency: string }, currency: string) {
  return (m.asset?.trim() || m.currency).toUpperCase() === currency.toUpperCase();
}

/** datetime-local input value ↔ ISO string. */
export function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
export const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : null);

const ERRORS = [
  "STATUS_VIA_RPC", "CAMPAIGN_LOCKED", "PHASE_LOCKED", "CAMPAIGN_CAP_BELOW_PHASES", "CAMPAIGN_CAP_EXCEEDED", "TOKEN_SUPPLY_EXCEEDED",
  "ALLOCATION_BELOW_USED", "CAMPAIGN_CLOSED", "BAD_TRANSITION", "NEEDS_APPROVAL", "NEEDS_START", "NEEDS_COUNTRIES", "NEEDS_PHASE",
  "PHASE_INCOMPLETE", "HAS_ORDERS", "CAMPAIGN_NOT_APPROVED", "SAME_APPROVER", "NOTE_REQUIRED", "APPROVAL_CLOSED", "AUTH",
  "SALES_DISABLED", "UNAVAILABLE", "NOT_LIVE", "BAD_QTY", "BELOW_MIN", "ABOVE_MAX", "METHOD_UNAVAILABLE", "METHOD_CURRENCY",
  "COUNTRY_NOT_ELIGIBLE", "KYC_REQUIRED", "ALLOCATION_EXCEEDED", "USER_LIMIT", "ORDER_CLOSED", "BAD_REFERENCE", "SELF_VERIFY",
  "ASSET_MISMATCH", "REFERENCE_USED", "ALLOCATION_CLOSED", "ALLOCATION_NOT_APPROVED", "SCHEDULE_EXISTS", "SCHEDULE_NOT_APPROVED",
  "SANDBOX_NO_DISTRIBUTION", "DISTRIBUTION_DISABLED", "TOKEN_NOT_DEPLOYED", "VESTING_IN_USE", "FORBIDDEN",
] as const;
/** Maps PRESALE_* database errors to translated messages. */
export function presaleErrorKey(message: string | undefined): DictKey {
  const m = message ?? "";
  const hit = [...ERRORS].sort((a, b) => b.length - a.length).find((e) => m.includes(`PRESALE_${e}`));
  if (hit) return `slErr_${hit}` as DictKey;
  if (m.includes("duplicate key") || m.includes("23505")) return "slErr_DUPLICATE";
  return "genericError";
}

/** Text that a spreadsheet would run as a formula gets a leading apostrophe; plain numbers stay as they are. */
export function neutralizeFormula(s: string) {
  if (/^-?\d+(\.\d+)?$/.test(s)) return s;
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
}

/** RFC 4180 CSV for admin exports, safe to open in spreadsheet apps. */
export function toCsv(rows: Record<string, unknown>[]) {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]!);
  const cell = (v: unknown) => {
    const s = neutralizeFormula(v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v));
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n");
}
export function downloadCsv(name: string, rows: Record<string, unknown>[]) {
  const blob = new Blob(["\ufeff" + toCsv(rows)], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- public data (definer functions expose only safe columns) ----------
export type PublicMethod = { id: string; name_fa: string; name_en: string; asset: string | null; network: string | null; currency: string; min_kyc_level: number };
export type PublicPhase = Omit<Phase, "admin_notes"> & {
  sold: number;
  methods: PublicMethod[];
  vesting: { name_fa: string; name_en: string; tge_percent: number; cliff_days: number; vesting_days: number; interval_days: number } | null;
};
export type PublicCampaign = {
  preview: boolean;
  sales_enabled: boolean;
  campaign: Omit<Campaign, "admin_notes" | "created_by" | "approved_by">;
  token: PublicToken;
  phases: PublicPhase[];
  countries: string[];
  faqs: { id: string; question_fa: string; question_en: string; answer_fa: string | null; answer_en: string | null }[];
};
export type CampaignCard = {
  id: string; slug: string; symbol: string; token_name: string; token_image: string | null;
  title_fa: string; title_en: string; summary_fa: string | null; summary_en: string | null; image_url: string | null;
  status: string; starts_at: string | null; ends_at: string | null; price_currency: string;
  phases: { id: string; phase_no: number; name_fa: string; name_en: string; status: string; price_per_token: number | null; starts_at: string | null; ends_at: string | null }[];
};

export const publicCampaignsQuery = (symbol?: string) => queryOptions({
  queryKey: ["presale", "public-list", symbol?.toUpperCase() ?? "all"],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("presale_public_list", symbol ? { _symbol: symbol } : {});
    if (error) throw error;
    return (data ?? []) as unknown as CampaignCard[];
  },
});

export const publicCampaignQuery = (symbol: string, slug: string) => queryOptions({
  queryKey: ["presale", "public", symbol.toUpperCase(), slug.toLowerCase()],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("presale_public_campaign", { _symbol: symbol, _slug: slug });
    if (error) throw error;
    return (data ?? null) as unknown as PublicCampaign | null;
  },
});

/** The phase customers should act on: the live one, else the next upcoming, else the latest. */
export function currentPhase<P extends { status: string; starts_at: string | null; ends_at: string | null; phase_no: number }>(phases: P[], now = new Date()) {
  const live = phases.find((p) => isLive(p.status, p.starts_at, p.ends_at, now));
  if (live) return live;
  const upcoming = phases.filter((p) => ["scheduled", "active"].includes(p.status) && p.starts_at && new Date(p.starts_at) > now)
    .sort((a, b) => new Date(a.starts_at!).getTime() - new Date(b.starts_at!).getTime())[0];
  return upcoming ?? phases[phases.length - 1] ?? null;
}

export type MyPresaleOrder = {
  id: string; order_no: number; status: string; verification_status: string; token_qty: number; unit_price: number; price_currency: string;
  total_amount: number; country_code: string; customer_reference: string | null; expires_at: string; created_at: string; admin_note: string | null;
  sandbox: boolean; symbol: string; campaign_slug: string; campaign_title_fa: string; campaign_title_en: string;
  phase_name_fa: string; phase_name_en: string; phase_no: number;
  method: { id: string; name_fa: string; name_en: string; asset: string | null; network: string | null; wallet_address: string | null; instructions_fa: string | null; instructions_en: string | null };
  allocation: { status: string; token_qty: number; schedule: { seq: number; offset_days: number; due_at: string | null; token_qty: number; status: string }[] } | null;
};
export const myPresaleOrdersQuery = queryOptions({
  queryKey: ["presale", "mine"],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("presale_my_orders");
    if (error) throw error;
    return (data ?? []) as unknown as MyPresaleOrder[];
  },
});

// ---------- admin data (admin-only RLS) ----------
export const campaignsAdminQuery = queryOptions({
  queryKey: ["presale", "admin", "campaigns"],
  queryFn: async () => {
    const { data, error } = await supabase.from("presale_campaigns").select("*, tokens(symbol,name)").order("sort").order("created_at", { ascending: false });
    if (error) throw error;
    return data ?? [];
  },
});
export const phasesAdminQuery = (campaignId: string) => queryOptions({
  queryKey: ["presale", "admin", "phases", campaignId],
  queryFn: async () => {
    const { data, error } = await supabase.from("presale_phases").select("*, presale_phase_payment_methods(method_id)").eq("campaign_id", campaignId).order("phase_no");
    if (error) throw error;
    return data ?? [];
  },
});
export const countriesAdminQuery = (campaignId: string) => queryOptions({
  queryKey: ["presale", "admin", "countries", campaignId],
  queryFn: async () => {
    const { data, error } = await supabase.from("presale_campaign_countries").select("country_code").eq("campaign_id", campaignId).order("country_code");
    if (error) throw error;
    return (data ?? []).map((r) => r.country_code);
  },
});
export const faqsAdminQuery = (campaignId: string) => queryOptions({
  queryKey: ["presale", "admin", "faqs", campaignId],
  queryFn: async () => {
    const { data, error } = await supabase.from("presale_campaign_faqs").select("*").eq("campaign_id", campaignId).order("sort").order("created_at");
    if (error) throw error;
    return data ?? [];
  },
});
export const phaseStatsQuery = queryOptions({
  queryKey: ["presale", "admin", "stats"],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("presale_phase_stats");
    if (error) throw error;
    return new Map((data ?? []).map((r) => [r.phase_id, r]));
  },
});
export const approvalsQuery = queryOptions({
  queryKey: ["presale", "admin", "approvals"],
  queryFn: async () => {
    const { data, error } = await supabase.from("presale_approvals")
      .select("*, presale_campaigns(title_fa,title_en,slug,sandbox,tokens(symbol)), presale_phases(name_fa,name_en,phase_no)")
      .order("requested_at", { ascending: false }).limit(200);
    if (error) throw error;
    return data ?? [];
  },
});
async function fetchAdminOrders() {
    const { data, error } = await supabase.from("presale_orders")
      .select("*, presale_campaigns(title_fa,title_en,slug), presale_phases(name_fa,name_en,phase_no), tokens(symbol,decimals), payment_methods(name_fa,name_en,network,asset), presale_payment_verifications(*), presale_allocations(id,status)")
      .order("created_at", { ascending: false }).limit(1000);
    if (error) throw error;
    return data ?? [];
}
export type AdminOrderRow = Awaited<ReturnType<typeof fetchAdminOrders>>[number];
export const ordersAdminQuery = queryOptions({ queryKey: ["presale", "admin", "orders"], queryFn: fetchAdminOrders });

async function fetchAdminAllocations() {
    const { data, error } = await supabase.from("presale_allocations")
      .select("*, presale_orders(order_no), tokens(symbol,contract_status,network), presale_campaigns(title_fa,title_en), presale_phases(name_fa,name_en,phase_no), vesting_schedules(name_fa,name_en), presale_distribution_schedules(*, presale_distribution_records(*))")
      .order("created_at", { ascending: false }).limit(1000);
    if (error) throw error;
    return data ?? [];
}
export type AdminAllocationRow = Awaited<ReturnType<typeof fetchAdminAllocations>>[number];
export const allocationsAdminQuery = queryOptions({ queryKey: ["presale", "admin", "allocations"], queryFn: fetchAdminAllocations });
export const vestingQuery = queryOptions({
  queryKey: ["presale", "admin", "vesting"],
  queryFn: async () => {
    const { data, error } = await supabase.from("vesting_schedules").select("*, tokens(symbol)").order("created_at");
    if (error) throw error;
    return data ?? [];
  },
});
export const presaleSettingsQuery = queryOptions({
  queryKey: ["presale", "admin", "settings"],
  queryFn: async () => {
    const { data, error } = await supabase.from("presale_settings").select("*").eq("id", 1).maybeSingle();
    if (error) throw error;
    return data;
  },
});
export const adminPaymentMethodsQuery = queryOptions({
  queryKey: ["presale", "admin", "payment-methods"],
  queryFn: async () => {
    const { data, error } = await supabase.from("payment_methods").select("id,name_fa,name_en,asset,currency,network,enabled,coming_soon,requires_license,kind,sort").order("sort");
    if (error) throw error;
    return data ?? [];
  },
});
export const PRESALE_AUDIT_ENTITIES = [
  "presale_campaigns", "presale_phases", "presale_campaign_countries", "presale_campaign_faqs", "presale_phase_payment_methods", "presale_approvals",
  "presale_orders", "presale_payment_verifications", "presale_allocations", "presale_distribution_schedules", "presale_distribution_records",
  "vesting_schedules", "presale_settings",
] as const;
export const presaleAuditQuery = queryOptions({
  queryKey: ["presale", "admin", "audit"],
  queryFn: async () => {
    const { data, error } = await supabase.from("commerce_audit").select("*").in("entity", [...PRESALE_AUDIT_ENTITIES]).order("created_at", { ascending: false }).limit(300);
    if (error) throw error;
    return data ?? [];
  },
});
export const profilesMapQuery = queryOptions({
  queryKey: ["presale", "admin", "profiles"],
  queryFn: async () => {
    const { data } = await supabase.from("profiles").select("id,email,full_name");
    return new Map((data ?? []).map((p) => [p.id, p]));
  },
});

/** Field names whose values differ between the audit snapshots (for the change log). */
export function changedFields(changes: unknown) {
  const c = (changes ?? {}) as { old?: Record<string, unknown> | null; new?: Record<string, unknown> | null };
  if (!c.old) return ["created"];
  if (!c.new) return ["deleted"];
  return Object.keys(c.new).filter((k) => k !== "updated_at" && JSON.stringify(c.new![k]) !== JSON.stringify(c.old![k]));
}
