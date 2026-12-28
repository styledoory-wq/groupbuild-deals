import { lazy, Suspense, useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X, Download, Smartphone, Loader2 } from "lucide-react";
import { documentMime, exportDocument } from "@/lib/deviceDocuments";
import { toast } from "sonner";
const PdfViewer = lazy(() => import("./PdfDocumentViewer"));

export default function DocumentPreview({ name, blob, error, onClose, onRetry, onSave }: {
  name: string; blob: Blob | null; error: boolean; onClose: () => void; onRetry: () => void; onSave?: () => Promise<void>;
}) {
  const [url, setUrl] = useState("");
  const [word, setWord] = useState<string | null>(null);
  const [wordError, setWordError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const mime = documentMime(name);
  useEffect(() => {
    if (!blob) return;
    if (mime.startsWith("image/")) {
      const u = URL.createObjectURL(blob); setUrl(u);
      return () => URL.revokeObjectURL(u);
    }
    if (mime.endsWith("document")) {
      let active = true;
      Promise.all([import("mammoth"), blob.arrayBuffer()])
        .then(([m, arrayBuffer]) => m.extractRawText({ arrayBuffer }))
        .then(r => { if (active) setWord(r.value); })
        .catch(() => { if (active) setWordError(true); });
      return () => { active = false; };
    }
  }, [blob, mime]);
  return <Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 bg-black/40 z-[140]" />
      <Dialog.Content className="fixed inset-0 z-[150] bg-[#faf9f5] flex flex-col p-0 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] lg:inset-y-8 lg:inset-x-[12%] lg:rounded-2xl overflow-hidden" dir="rtl">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[#b8a16d]/70 bg-gradient-to-br from-[#315b47] to-[#193e2e] text-[#fffdf5]">
          <Dialog.Close aria-label="סגירה" className="p-2 rounded-full border border-white/25 bg-white/10"><X size={22}/></Dialog.Close>
          <Dialog.Title className="min-w-0 flex-1 text-base font-semibold break-words line-clamp-2">{name}</Dialog.Title>
        </div>
        <Dialog.Description className="sr-only">תצוגת מסמך ופעולות שמירה</Dialog.Description>
        {blob && <div className="flex flex-wrap gap-2 p-3 border-b border-[#dfddd1] bg-[#fffdf8] text-sm">
          <button className="rounded-xl bg-[#31594b] text-white min-h-11 px-3 py-2 flex gap-2 items-center font-medium" onClick={() => void exportDocument(blob,name).catch(e => { if (e?.name !== "AbortError") toast.error("לא ניתן לייצא את הקובץ"); })}><Download size={16}/> שמירה לקבצים / שיתוף</button>
          {onSave && <button disabled={saving || saved} className="rounded-xl border border-[#cbd8c9] bg-[#e8eee4] text-[#31594b] min-h-11 px-3 py-2 flex gap-2 items-center font-medium" onClick={async () => {setSaving(true); try { await onSave(); setSaved(true); } catch { toast.error("לא ניתן לשמור במכשיר"); } finally { setSaving(false); }}}><Smartphone size={16}/> {saved ? "נשמר במכשיר" : saving ? "שומר…" : "שמור גם במכשיר"}</button>}
        </div>}
        {error ? <div className="p-6 text-center"><p>לא ניתן לפתוח את המסמך כרגע.</p><button className="underline mt-3" onClick={onRetry}>נסה שוב</button></div> : !blob ? <div className="p-8 flex justify-center gap-2"><Loader2 className="animate-spin"/> טוען מסמך…</div>
        : mime === "application/pdf" ? <Suspense fallback={<p className="p-6 text-center">טוען תצוגה…</p>}><PdfViewer blob={blob}/></Suspense>
        : mime.startsWith("image/") ? <div className="flex-1 overflow-auto p-3"><img src={url || undefined} className="mx-auto max-w-full object-contain" alt={name}/></div>
        : mime.endsWith("document") ? <div className="flex-1 overflow-auto p-5"><p className="mb-4 text-sm text-muted-foreground">תצוגת טקסט בלבד. לשמירת העיצוב המקורי פתחו את הקובץ במכשיר.</p>{wordError ? "לא ניתן להציג את המסמך." : word === null ? "טוען…" : <div className="whitespace-pre-wrap break-words bg-white p-4 rounded-xl">{word}</div>}</div>
        : <p className="p-6 text-center">לקובץ זה אין תצוגה פנימית. ניתן לשמור אותו ולפתוח במכשיר.</p>}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
