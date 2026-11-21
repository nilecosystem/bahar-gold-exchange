import coinLogo from "@/design-system/nile-ecosystem-hub-4e3982/assets/nile-token-logo-sm.png";
import { downloadCsv } from "./nile";

/**
 * Branded downloadable reports. Every PDF carries the NILE coin logo, the
 * report title, when it was generated and the official contact details.
 * Print colours approximate the site's oklch tokens (PDFs need RGB).
 */
const NAVY: [number, number, number] = [11, 20, 48];
const GOLD: [number, number, number] = [226, 186, 92];
const INK: [number, number, number] = [30, 36, 56];
const MUTED: [number, number, number] = [110, 118, 140];
export const REPORT_FOOTER = "Nile Ecosystem · nileecosystem.com · owner@nileecosystem.com";

/** Turns a cell value into report text. */
export function reportCell(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

/** Column keys in first-seen order, with readable labels ("balance_after" → "Balance after"). */
export function reportColumns(rows: Record<string, unknown>[]): { key: string; label: string }[] {
  const keys = Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
  return keys.map((key) => {
    const words = key.replace(/_/g, " ").trim();
    return { key, label: words.charAt(0).toUpperCase() + words.slice(1) };
  });
}

async function logoDataUrl(): Promise<string | null> {
  try {
    const res = await fetch(coinLogo);
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(typeof r.result === "string" ? r.result : null);
      r.onerror = () => resolve(null);
      r.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export interface BrandedReport {
  /** File name without extension. */
  filename: string;
  title: string;
  subtitle?: string;
  rows: Record<string, unknown>[];
}

export async function downloadBrandedPdf({ filename, title, subtitle, rows }: BrandedReport) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const columns = reportColumns(rows);
  const doc = new jsPDF({ orientation: columns.length > 6 ? "landscape" : "portrait", unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const logo = await logoDataUrl();
  const generated = new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });

  const drawHeader = () => {
    doc.setFillColor(...NAVY);
    doc.rect(0, 0, pageW, 78, "F");
    if (logo) doc.addImage(logo, "PNG", 32, 15, 48, 48);
    doc.setTextColor(...GOLD);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("NILE", 92, 38);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text("E C O S Y S T E M", 92, 52);
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(13);
    doc.setFont("helvetica", "bold");
    doc.text(title, pageW - 32, 36, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(`Generated ${generated}`, pageW - 32, 52, { align: "right" });
  };

  const drawFooter = (page: number, total: number) => {
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.8);
    doc.line(32, pageH - 34, pageW - 32, pageH - 34);
    doc.setTextColor(...MUTED);
    doc.setFontSize(7.5);
    doc.text(REPORT_FOOTER, 32, pageH - 20);
    doc.text(`Page ${page} of ${total}`, pageW - 32, pageH - 20, { align: "right" });
  };

  let startY = 100;
  if (subtitle) {
    doc.setTextColor(...INK);
    doc.setFontSize(9);
    const lines = doc.splitTextToSize(subtitle, pageW - 64) as string[];
    doc.text(lines, 32, 100);
    startY = 100 + lines.length * 12 + 6;
  }

  if (rows.length === 0) {
    drawHeader();
    doc.setTextColor(...MUTED);
    doc.setFontSize(10);
    doc.text("No records to show.", 32, startY + 10);
  } else {
    autoTable(doc, {
      startY,
      head: [columns.map((c) => c.label)],
      body: rows.map((r) => columns.map((c) => reportCell(r[c.key]))),
      margin: { top: 100, left: 32, right: 32, bottom: 48 },
      styles: { fontSize: 7.5, cellPadding: 4, textColor: INK, overflow: "linebreak" },
      headStyles: { fillColor: NAVY, textColor: GOLD, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [246, 243, 234] },
      didDrawPage: drawHeader,
    });
  }

  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    drawFooter(i, total);
  }
  doc.save(`${filename}.pdf`);
}

/** CSV for spreadsheets plus the branded PDF, from the same rows. */
export function downloadReport(kind: "csv" | "pdf", report: BrandedReport) {
  if (kind === "csv") {
    downloadCsv(`${report.filename}.csv`, report.rows);
    return Promise.resolve();
  }
  return downloadBrandedPdf(report);
}
