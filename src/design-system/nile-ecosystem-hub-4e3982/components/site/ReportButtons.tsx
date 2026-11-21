import { useState } from "react";
import { Download, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/design-system/nile-ecosystem-hub-4e3982/components/ui/button";
import { downloadReport, type BrandedReport } from "@/design-system/nile-ecosystem-hub-4e3982/lib/branded-report";

/** "CSV" and branded "PDF" download buttons for one report. */
export function ReportButtons({
  report,
  disabled,
  size = "default",
  csvLabel = "Export CSV",
}: {
  report: () => BrandedReport | null;
  disabled?: boolean;
  size?: "default" | "sm";
  csvLabel?: string;
}) {
  const [busy, setBusy] = useState(false);
  async function run(kind: "csv" | "pdf") {
    const r = report();
    if (!r) return;
    setBusy(true);
    try {
      await downloadReport(kind, r);
    } catch (e) {
      console.error(e);
      toast.error("Couldn't create the file. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="glass" size={size} disabled={disabled || busy} onClick={() => run("csv")}>
        <Download /> {csvLabel}
      </Button>
      <Button variant="glass" size={size} disabled={disabled || busy} onClick={() => run("pdf")}>
        <FileText /> PDF
      </Button>
    </div>
  );
}
