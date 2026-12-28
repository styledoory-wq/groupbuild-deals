import { useEffect, useRef, useState } from "react";
import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from "pdfjs-dist/legacy/build/pdf.mjs";
import workerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import { ChevronRight, ChevronLeft, Minus, Plus } from "lucide-react";
GlobalWorkerOptions.workerSrc = workerUrl;

export default function PdfDocumentViewer({ blob }: { blob: Blob }) {
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(true);
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let disposed = false;
    let task: ReturnType<typeof getDocument> | undefined;
    setPdf(null); setPage(1); setError(false); setBusy(true);
    blob.arrayBuffer().then(data => {
      if (disposed) return;
      task = getDocument({ data: new Uint8Array(data), isEvalSupported: false, useSystemFonts: true, useWasm: false });
      return task.promise.then(doc => { if (!disposed) setPdf(doc); });
    }).catch(() => { if (!disposed) { setError(true); setBusy(false); } });
    return () => { disposed = true; void task?.destroy().catch(() => {}); };
  }, [blob]);
  useEffect(() => {
    if (!pdf) return;
    let disposed = false;
    let render: ReturnType<Awaited<ReturnType<PDFDocumentProxy["getPage"]>>["render"]> | undefined;
    setBusy(true);
    setError(false);
    pdf.getPage(page).then(p => {
      if (disposed || !canvas.current) return;
      const el = canvas.current;
      const base = p.getViewport({ scale: 1 });
      const width = Math.max(220, (frame.current?.clientWidth || 600) - 24) * zoom;
      const scale = Math.min(1800 / base.width, 1800 / base.height, width * Math.min(devicePixelRatio || 1, 2) / base.width);
      const viewport = p.getViewport({ scale });
      el.width = Math.ceil(viewport.width); el.height = Math.ceil(viewport.height);
      el.style.width = Math.round(width) + "px";
      el.style.height = "auto";
      render = p.render({ canvas: el, viewport });
      return render.promise.then(() => { if (!disposed) setBusy(false); });
    }).catch(() => { if (!disposed) { setError(true); setBusy(false); } });
    return () => { disposed = true; render?.cancel(); };
  }, [pdf, page, zoom]);
  return <div className="flex flex-col flex-1 min-h-0" dir="rtl">
    <div className="flex items-center justify-center flex-wrap gap-3 p-2 border-b bg-white text-sm">
      <button aria-label="עמוד קודם" onClick={() => setPage(p => p - 1)} disabled={busy || page <= 1}><ChevronRight /></button>
      <span dir="ltr">{page} / {pdf?.numPages || "…"}</span>
      <button aria-label="עמוד הבא" onClick={() => setPage(p => p + 1)} disabled={busy || !pdf || page >= pdf.numPages}><ChevronLeft /></button>
      <button aria-label="הקטנה" onClick={() => setZoom(z => Math.max(1,z-.25))} disabled={busy || zoom <= 1}><Minus /></button>
      <button aria-label="הגדלה" onClick={() => setZoom(z => Math.min(2.5,z+.25))} disabled={busy || zoom >= 2.5}><Plus /></button>
    </div>
    <div ref={frame} className="flex-1 overflow-auto p-3 bg-[#e9e8e2]" dir="ltr">
      {busy && <p dir="rtl" className="text-center py-4 text-sm">טוען תצוגה…</p>}
      {error && <p dir="rtl" className="text-center p-5">לא הצלחנו להציג את ה-PDF. אפשר לשמור את הקובץ ולפתוח אותו במכשיר.</p>}
      <canvas ref={canvas} className="block mx-auto bg-white" style={{display: busy || error ? "none" : "block"}} aria-label="עמוד PDF" />
    </div>
  </div>;
}
