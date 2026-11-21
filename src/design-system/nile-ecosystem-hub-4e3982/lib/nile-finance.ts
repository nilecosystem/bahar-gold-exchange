// Pure investment, withdrawal and referral rules. Re-exported from nile.ts.
// Keep free of React and backend imports.

// ---------- Investment plans ----------
// Mirrors public.plan_effective_rate in the database.
export function effectiveAnnualRate(
  rate: number | string | null | undefined,
  multiplier?: number | string | null,
  bonusPercent?: number | string | null,
): number | null {
  if (rate === null || rate === undefined || rate === "") return null;
  const r = Number(rate);
  if (!Number.isFinite(r)) return null;
  const m = multiplier === null || multiplier === undefined || multiplier === "" ? 1 : Number(multiplier);
  const b = bonusPercent === null || bonusPercent === undefined || bonusPercent === "" ? 0 : Number(bonusPercent);
  return Math.round(r * m * (1 + b / 100) * 1e8) / 1e8;
}

// One day's calculation for a position, as recorded by run_daily_accruals.
export function dailyAccrual(principal: number, annualRatePercent: number): number {
  return Math.round(((principal * annualRatePercent) / 100 / 365) * 1e12) / 1e12;
}

// Plan 3: the highest switched-on tier whose minimum the amount reaches.
export function applicableTier<T extends { min_amount_usd: number | string | null; enabled: boolean }>(
  tiers: T[],
  amountUsd: number,
): T | null {
  const eligible = tiers
    .filter((t) => t.enabled && t.min_amount_usd !== null && Number(t.min_amount_usd) <= amountUsd)
    .sort((a, b) => Number(b.min_amount_usd) - Number(a.min_amount_usd));
  return eligible[0] ?? null;
}

// Round upward to a sensible precision (2 significant figures).
export function roundUpSignificant(x: number, sig = 2): number {
  if (!Number.isFinite(x) || x <= 0) return 0;
  const p = Math.floor(Math.log10(x)) - sig + 1;
  const f = Math.pow(10, p);
  const v = Math.ceil(Number((x / f).toPrecision(12))) * f;
  return Number(v.toPrecision(sig + 1));
}

// Indicative minimum in asset units for a USD target (e.g. ≈ 1,000 USDT).
export function indicativeMinUnits(usdTarget: number, priceUsd: number | string | null | undefined): number | null {
  const p = Number(priceUsd);
  if (!priceUsd || !Number.isFinite(p) || p <= 0) return null;
  return roundUpSignificant(usdTarget / p);
}

export interface PlanLike {
  category: string;
  annual_rate_percent: number | string | null;
  nile_multiplier?: number | string | null;
  rate_basis: string | null;
  terms: string | null;
  asset_id?: string | null;
  min_amount_units?: number | string | null;
  min_usd_equivalent?: number | string | null;
  min_amount_usd?: number | string | null;
  duration_days?: number | null;
}

// Mirrors the database rule in validate_investment_plan.
export function planMissing(plan: PlanLike, legalApproved: boolean): string[] {
  const missing: string[] = [];
  const empty = (v: unknown) => v === null || v === undefined || v === "";
  if (!legalApproved) missing.push("legal approval in Settings");
  if (empty(plan.annual_rate_percent)) missing.push("rate");
  if (plan.category === "nile" && empty(plan.nile_multiplier)) missing.push("NILE multiplier");
  if (!plan.rate_basis?.trim()) missing.push("calculation basis");
  if (!plan.terms?.trim()) missing.push("terms");
  if (plan.category === "asset" && (!plan.asset_id || (empty(plan.min_amount_units) && empty(plan.min_usd_equivalent))))
    missing.push("asset and minimum");
  if (plan.category === "time" && !plan.duration_days) missing.push("duration");
  if (plan.category === "amount" && empty(plan.min_amount_usd)) missing.push("tier minimum");
  return missing;
}

export function canEnablePlan(plan: PlanLike, legalApproved: boolean): boolean {
  return planMissing(plan, legalApproved).length === 0;
}

export function capacityRemaining(capacity: number | null | undefined, used: number): number | null {
  if (capacity === null || capacity === undefined) return null;
  return Math.max(0, capacity - used);
}

export function withdrawalAvailableAt(requestedAt: Date, noticeHours: number): Date {
  return new Date(requestedAt.getTime() + noticeHours * 3600_000);
}

// ---------- Addresses ----------
const B58 = "[1-9A-HJ-NP-Za-km-z]";
export function isValidAddress(kind: string | null | undefined, address: string): boolean {
  const a = address.trim();
  if (a.length < 10 || a.length > 200) return false;
  switch (kind) {
    case "evm":
      return /^0x[0-9a-fA-F]{40}$/.test(a);
    case "tron":
      return new RegExp(`^T${B58}{33}$`).test(a);
    case "solana":
      return new RegExp(`^${B58}{32,44}$`).test(a);
    case "utxo":
      return /^(bc1|ltc1|bitcoincash:|[13LMDXq])[0-9A-Za-z:]{20,90}$/.test(a);
    default:
      return /^[0-9A-Za-z:._-]{10,200}$/.test(a);
  }
}

// ---------- Ledger ----------
export interface LedgerRow {
  asset_id: string;
  bucket: string;
  amount_units: number | string;
}
export type LedgerSummary = Record<string, { principal: number; earnings: number; reward_principal: number }>;
export function summariseLedger(rows: LedgerRow[]): LedgerSummary {
  const out: LedgerSummary = {};
  for (const r of rows) {
    const s = (out[r.asset_id] ??= { principal: 0, earnings: 0, reward_principal: 0 });
    if (r.bucket === "principal" || r.bucket === "earnings" || r.bucket === "reward_principal") {
      s[r.bucket] = Math.round((s[r.bucket] + Number(r.amount_units)) * 1e12) / 1e12;
    }
  }
  return out;
}

// ---------- Referrals ----------
export const REFERRAL_MAX_LEVELS = 10;

export function referralRewardUnits(baseUnits: number, percent: number | string | null): number {
  if (percent === null || percent === "") return 0;
  return Math.round(((baseUnits * Number(percent)) / 100) * 1e12) / 1e12;
}

export interface RankLike {
  name: string;
  sort_order: number;
  min_direct_referrals: number | null;
  min_team_size: number | null;
  min_team_volume_usd: number | string | null;
}
export interface ReferralStats {
  direct: number;
  team: number;
  team_volume_usd: number;
}

// A rank counts only when at least one threshold is configured and all configured thresholds are met.
export function rankReached(rank: RankLike, s: ReferralStats): boolean {
  const checks: boolean[] = [];
  if (rank.min_direct_referrals !== null) checks.push(s.direct >= rank.min_direct_referrals);
  if (rank.min_team_size !== null) checks.push(s.team >= rank.min_team_size);
  if (rank.min_team_volume_usd !== null) checks.push(s.team_volume_usd >= Number(rank.min_team_volume_usd));
  return checks.length > 0 && checks.every(Boolean);
}

export function currentRank<T extends RankLike>(ranks: T[], s: ReferralStats): { current: T | null; next: T | null } {
  const sorted = [...ranks].sort((a, b) => a.sort_order - b.sort_order);
  let current: T | null = null;
  for (const r of sorted) {
    if (rankReached(r, s)) current = r;
    else break;
  }
  const idx = current ? sorted.indexOf(current) : -1;
  return { current, next: sorted[idx + 1] ?? null };
}

export function referralBadges(s: ReferralStats): string[] {
  const b: string[] = [];
  if (s.direct >= 1) b.push("First referral");
  if (s.direct >= 10) b.push("10 direct referrals");
  if (s.team >= 50) b.push("Team of 50");
  if (s.team >= 250) b.push("Team of 250");
  return b;
}

export const REFERRAL_STORAGE_KEY = "nile_ref";
export function normaliseReferralCode(raw: string | null | undefined): string | null {
  const c = (raw ?? "").trim().toUpperCase();
  return /^[A-Z0-9]{6,16}$/.test(c) ? c : null;
}

// ---------- Display helpers ----------
export const POSITION_STATUS: Record<string, { label: string; tone: "success" | "warning" | "muted" | "electric" | "gold" }> = {
  pending_deposit: { label: "Waiting for deposit", tone: "warning" },
  active: { label: "Active", tone: "success" },
  matured: { label: "Matured", tone: "electric" },
  closing: { label: "Withdrawal requested", tone: "warning" },
  closed: { label: "Closed", tone: "muted" },
  cancelled: { label: "Cancelled", tone: "muted" },
  rejected: { label: "Deposit rejected", tone: "muted" },
};

export const PLAN_CATEGORY_LABEL: Record<string, string> = {
  asset: "Plan 1 · Asset-based",
  time: "Plan 2 · Time-based",
  amount: "Plan 3 · Amount-based",
  nile: "Plan 4 · NILE benefits",
};

export function formatUnits(n: number | string | null | undefined, symbol?: string): string {
  if (n === null || n === undefined || n === "") return "—";
  const v = Number(n);
  if (!Number.isFinite(v)) return "—";
  const abs = Math.abs(v);
  const digits = abs === 0 ? 0 : abs < 0.0001 ? 10 : abs < 1 ? 8 : abs < 1000 ? 6 : 2;
  const s = new Intl.NumberFormat("en-GB", { maximumFractionDigits: digits }).format(v);
  return symbol ? `${s} ${symbol}` : s;
}

export function explorerTxUrl(explorer: string | null | undefined, kind: string | null | undefined, hash: string): string | null {
  if (!explorer || !hash) return null;
  const base = explorer.replace(/\/+$/, "");
  if (kind === "tron") return `${base}/#/transaction/${hash}`;
  if (base.includes("blockchair.com")) return `${base}/transaction/${hash}`;
  if (kind === "xrpl") return `${base}/transactions/${hash}`;
  if (kind === "near") return `${base}/txns/${hash}`;
  if (kind === "ton") return `${base}/transaction/${hash}`;
  return `${base}/tx/${hash}`;
}
