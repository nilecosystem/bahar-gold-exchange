import { useEffect, useRef, useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import type { PDFDocumentProxy } from "pdfjs-dist";

/** Render only the supplied document, without a browser PDF toolbar or download/print controls. */
export function PdfDocumentLink({ url, title, children, className }: { url: string; title: string; children?: ReactNode; className?: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return <><button type="button" className={`text-start ${className ?? "text-primary underline"}`} onClick={() => setOpen(true)}>{children ?? t("pdfView")}</button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[94vh] max-w-4xl overflow-y-auto print:hidden" aria-describedby={undefined}>
      <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
      {open && <PdfReader url={url} />}
    </DialogContent></Dialog></>;
}

function PdfReader({ url }: { url: string }) {
  const { t } = useI18n();
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let live = true;
    let task: { destroy: () => Promise<void> } | undefined;
    const abort = new AbortController();
    void (async () => {
      try {
        const response = await fetch(url, { signal: abort.signal, cache: "no-store" });
        if (!response.ok) throw new Error("unavailable");
        const data = new Uint8Array(await response.arrayBuffer());
        const [pdfjs, { default: workerUrl }] = await Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")]);
        if (!live) return;
        pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
        const loading = pdfjs.getDocument({ data });
        task = loading;
        const document = await loading.promise;
        if (live) setPdf(document);
      } catch { if (live) { setFailed(true); setBusy(false); } }
    })();
    return () => { live = false; abort.abort(); void task?.destroy(); };
  }, [url]);
  useEffect(() => {
    if (!pdf) return;
    let live = true;
    let render: { cancel: () => void } | undefined;
    setBusy(true);
    void (async () => {
      try {
        const sheet = await pdf.getPage(page);
        const target = canvas.current;
        if (!live || !target) return;
        const viewport = sheet.getViewport({ scale: 1.4 });
        target.width = Math.ceil(viewport.width); target.height = Math.ceil(viewport.height);
        const context = target.getContext("2d");
        if (!context) throw new Error("canvas");
        const job = sheet.render({ canvas: target, canvasContext: context, viewport });
        render = job;
        await job.promise;
        if (live) setBusy(false);
      } catch { if (live) { setFailed(true); setBusy(false); } }
    })();
    return () => { live = false; render?.cancel(); };
  }, [pdf, page]);
  return <div className="space-y-3" onContextMenu={(e) => e.preventDefault()}>
    {failed ? <p role="alert">{t("pdfFailed")}</p> : <>
      {pdf && <div className="flex items-center justify-center gap-3"><Button variant="outline" disabled={busy || page <= 1} onClick={() => setPage(page - 1)}>{t("pdfPrevious")}</Button><span dir="ltr">{page} / {pdf.numPages}</span><Button variant="outline" disabled={busy || page >= pdf.numPages} onClick={() => setPage(page + 1)}>{t("pdfNext")}</Button></div>}
      {busy && <p role="status">{t("pdfLoading")}</p>}
      <canvas ref={canvas} aria-label={t("pdfView")} className="mx-auto h-auto max-w-full select-none bg-card print:hidden" />
    </>}
  </div>;
}
