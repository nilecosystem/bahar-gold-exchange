// Pure business rules shared by public pages, admin and tests.
// Keep this file free of React and backend imports.

export type AppRole =
  | "super_admin"
  | "admin"
  | "support_manager"
  | "finance_operator"
  | "content_manager"
  | "auditor";

export const ROLE_LABELS: Record<AppRole, string> = {
  super_admin: "Super Admin / Founder",
  admin: "Administrator",
  support_manager: "Support Manager",
  finance_operator: "Finance Operator",
  content_manager: "Content Manager",
  auditor: "Read-only Auditor",
};

export const ALL_ROLES = Object.keys(ROLE_LABELS) as AppRole[];

// Mirrors the database access rules. The database is the real enforcement;
// this only decides which controls to show.
export const PERMISSIONS = {
  view_admin: ALL_ROLES,
  view_users: ALL_ROLES,
  manage_users: ["super_admin", "admin"],
  manage_roles: ["super_admin"],
  manage_settings: ["super_admin"],
  view_wallets: ["super_admin", "admin", "finance_operator"],
  manage_wallets: ["super_admin"],
  manage_registry: ["super_admin", "admin"],
  manage_presale: ["super_admin", "admin"],
  manage_token_contracts: ["super_admin", "admin"],
  manage_tokenomics: ["super_admin", "admin", "content_manager"],
  manage_content: ["super_admin", "admin", "content_manager"],
  view_support: ["super_admin", "admin", "support_manager", "auditor"],
  manage_support: ["super_admin", "admin", "support_manager"],
  view_audit: ["super_admin", "admin", "auditor"],
  view_finance: ["super_admin", "admin", "finance_operator", "auditor"],
  manage_finance: ["super_admin", "admin", "finance_operator"],
  approve_adjustments: ["super_admin", "admin"],
  manage_referrals: ["super_admin", "admin"],
  run_accruals: ["super_admin"],
} as const satisfies Record<string, readonly AppRole[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(roles: readonly AppRole[] | undefined, permission: Permission): boolean {
  if (!roles || roles.length === 0) return false;
  const allowed = PERMISSIONS[permission] as readonly AppRole[];
  return roles.some((r) => allowed.includes(r));
}

// ---------- Tokenomics ----------
export const PLANNED_TOTAL_SUPPLY = 1_000_000_000_000;
export const PRESALE_ALLOCATION = 200_000_000_000;
export const PRESALE_PRICE_USD = 0.005;

export function tokenomicsTotal(allocations: { percent: number | string }[]): number {
  const sum = allocations.reduce((acc, a) => acc + Number(a.percent || 0), 0);
  return Math.round(sum * 1000) / 1000;
}

export function canPublishTokenomics(allocations: { percent: number | string }[]): boolean {
  return allocations.length > 0 && tokenomicsTotal(allocations) === 100;
}

// ---------- Presale ----------
export interface PhaseNumbers {
  allocation_tokens: number | string;
  sold_tokens: number | string;
}

export function presaleProgress(phase: PhaseNumbers) {
  const allocation = Math.max(0, Number(phase.allocation_tokens) || 0);
  const sold = Math.min(allocation, Math.max(0, Number(phase.sold_tokens) || 0));
  const remaining = allocation - sold;
  const percent = allocation > 0 ? (sold / allocation) * 100 : 0;
  return { allocation, sold, remaining, percent };
}

export function presaleTotals(phases: PhaseNumbers[]) {
  return phases.reduce(
    (acc, p) => {
      const pr = presaleProgress(p);
      acc.allocation += pr.allocation;
      acc.sold += pr.sold;
      acc.remaining += pr.remaining;
      return acc;
    },
    { allocation: 0, sold: 0, remaining: 0 },
  );
}

export function isPresaleOpen(
  approved: boolean,
  phases: { status: string }[],
): boolean {
  return approved && phases.some((p) => p.status === "active");
}

// ---------- Formatting ----------
export function formatNumber(n: number | string | null | undefined, maxFraction = 2): string {
  if (n === null || n === undefined || n === "") return "—";
  const v = Number(n);
  if (!Number.isFinite(v)) return "—";
  return new Intl.NumberFormat("en-GB", { maximumFractionDigits: maxFraction }).format(v);
}

export function formatUsd(n: number | string | null | undefined, maxFraction = 6): string {
  if (n === null || n === undefined || n === "") return "—";
  const v = Number(n);
  if (!Number.isFinite(v)) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: Math.min(2, maxFraction),
    maximumFractionDigits: maxFraction,
  }).format(v);
}

export function formatDate(d: string | null | undefined, withTime = false): string {
  if (!d) return "—";
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    ...(withTime ? { timeStyle: "short" } : {}),
  }).format(date);
}

export function explorerAddressUrl(
  explorer: string | null | undefined,
  kind: string | null | undefined,
  address: string,
): string | null {
  if (!explorer) return null;
  const base = explorer.replace(/\/+$/, "");
  switch (kind) {
    case "evm":
      return `${base}/address/${address}`;
    case "tron":
      return `${base}/#/address/${address}`;
    case "solana":
      return `${base}/account/${address}`;
    default:
      return base;
  }
}

export function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return "";
  const headers = Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
  const esc = (v: unknown) => {
    if (v === null || v === undefined) return "";
    const s = typeof v === "object" ? JSON.stringify(v) : String(v);
    // Neutralise spreadsheet formula injection
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join(
    "\n",
  );
}

export function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  const blob = new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function settingBool(settings: Record<string, unknown> | undefined, key: string): boolean {
  return settings?.[key] === true;
}

export * from "./nile-finance";
