import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Cloud, FileText, FolderOpen, Loader2, Plus, Smartphone, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { MobileShell } from "@/components/layout/MobileShell";
import { BottomNav } from "@/components/layout/BottomNav";
import { supabase } from "@/integrations/supabase/client";
import { useApp } from "@/store/AppStore";
import { toast } from "sonner";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { withRequestTimeout } from "@/lib/clientCache";
import { resolveMyProjectId } from "@/lib/projectClient";
import { DEVICE_LIMIT, FILE_LIMIT, documentMime, formatDocumentSize, listDeviceDocuments, mergeDocuments, putDeviceDocument, readDeviceDocument, removeDeviceDocument, type DocumentRow, type DeviceDocument } from "@/lib/deviceDocuments";
import DocumentPreview from "@/components/resident/DocumentPreview";

const CATEGORIES = [
  { value: "plans", label: "תוכניות בנייה" }, { value: "approvals", label: "אישורים" },
  { value: "contracts", label: "חוזים" }, { value: "photos", label: "תמונות" },
  { value: "general", label: "מסמכים כלליים" },
];
type Item = ReturnType<typeof mergeDocuments>[number];
type Destination = "device" | "cloud" | "both";
const card = "rounded-2xl border border-[#e2ded3] bg-[#fffdf8] shadow-sm";
const chip = (active: boolean) => "rounded-full border px-3 py-2 text-xs font-medium " + (active ? "border-[#31594b] bg-[#31594b] text-white" : "border-[#dedbd1] bg-white text-[#42574c]");

export default function MyDocuments() {
  const { user, authReady } = useApp();
  return <MobileShell>
    {authReady && user ? <DocumentLibrary key={user.id} ownerId={user.id}/> : <p className="p-8 text-center">{authReady ? "יש להתחבר כדי לגשת למסמכים." : "טוען…"}</p>}
    <BottomNav role="resident" />
  </MobileShell>;
}

function DocumentLibrary({ ownerId }: { ownerId: string }) {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const input = useRef<HTMLInputElement>(null);
  const [cloud, setCloud] = useState<DocumentRow[]>([]);
  const [local, setLocal] = useState<DeviceDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [cloudError, setCloudError] = useState(false);
  const [localError, setLocalError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [category, setCategory] = useState("general");
  const [filter, setFilter] = useState("");
  const [destination, setDestination] = useState<Destination>("device");
  const [preview, setPreview] = useState<{ item: Item; blob: Blob | null; error: boolean; token: number } | null>(null);
  const previewSeq = useRef(0);
  const loadSeq = useRef(0);
  const mounted = useRef(true);
  const assertOwner = useCallback(async () => {
    const { data } = await withRequestTimeout(supabase.auth.getSession());
    if (data.session?.user.id !== ownerId) throw new Error("יש להתחבר מחדש");
  }, [ownerId]);
  const reload = useCallback(async () => {
    const token = ++loadSeq.current;
    setLoading(true);
    const active = () => mounted.current && token === loadSeq.current;
    const cloudTask = async () => {
      await assertOwner();
      const pid = await withRequestTimeout(resolveMyProjectId(ownerId));
      const query = supabase.from("documents").select("id,file_name,file_url,category,file_size,created_at").eq("is_deleted", false).order("created_at", { ascending: false });
      const { data, error } = await withRequestTimeout(pid ? query.or("project_id.eq." + pid + ",and(user_id.eq." + ownerId + ",project_id.is.null)") : query.eq("user_id", ownerId));
      if (error) throw error;
      if (active()) { setCloud(data || []); setCloudError(false); }
    };
    const localTask = async () => {
      const data = await withRequestTimeout(listDeviceDocuments(ownerId), 5000);
      if (active()) { setLocal(data); setLocalError(false); }
    };
    await Promise.all([cloudTask().catch(() => { if (active()) setCloudError(true); }), localTask().catch(() => { if (active()) setLocalError(true); })]);
    if (active()) setLoading(false);
  }, [ownerId, assertOwner]);
  useEffect(() => { mounted.current = true; void reload(); return () => { mounted.current = false; ++loadSeq.current; ++previewSeq.current; }; }, [reload]);

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || busy) return;
    const mime = documentMime(file.name);
    if (!mime) { toast.error("ניתן לשמור PDF, תמונות ומסמכי Word"); return; }
    if (!file.size || file.size > FILE_LIMIT) { toast.error("גודל קובץ נתמך: עד 20 MB"); return; }
    setBusy(true);
    const doc: DocumentRow = { id: crypto.randomUUID(), file_name: file.name, file_size: file.size, category, created_at: new Date().toISOString() };
    let cloudId: string | undefined;
    let localSaved = false;
    let cloudSaved = false;
    try {
      if (destination !== "cloud") {
        await putDeviceDocument(ownerId, doc, file);
        localSaved = true;
      }
      if (destination !== "device") {
        await assertOwner();
        const path = ownerId + "/" + doc.id + "_" + file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const { error: uploadError } = await supabase.storage.from("resident-documents").upload(path, file, { upsert: false, contentType: mime });
        if (uploadError) throw uploadError;
        const { error: insertError } = await supabase.from("documents").insert({ id: doc.id, user_id: ownerId, file_name: doc.file_name, file_url: path, category, file_size: file.size });
        if (insertError) { await supabase.storage.from("resident-documents").remove([path]); throw insertError; }
        cloudId = doc.id; cloudSaved = true;
      }
      if (destination === "both" && cloudId) {
        await putDeviceDocument(ownerId, doc, file, cloudId);
      }
      toast.success("המסמך נשמר");
    } catch (e) {
      toast.error(cloudSaved ? "המסמך נשמר בענן; הסנכרון המקומי לא הושלם" : localSaved ? "נשמר במכשיר, אך השמירה בענן נכשלה" : e instanceof Error ? e.message : "לא ניתן לשמור את המסמך");
    } finally { if (mounted.current) { setBusy(false); void reload(); } }
  };
  const open = async (item: Item) => {
    const token = ++previewSeq.current;
    setPreview({ item, token, blob: null, error: false });
    try {
      let blob = item.localId ? await withRequestTimeout(readDeviceDocument(ownerId, item.localId), 5000).catch(() => undefined) : undefined;
      if (!blob && item.cloud && item.file_url) {
        await assertOwner();
        const { data, error } = await withRequestTimeout(supabase.storage.from("resident-documents").download(item.file_url));
        if (error) throw error;
        blob = data;
      }
      if (!blob) throw new Error("הקובץ אינו זמין");
      if (token === previewSeq.current && mounted.current) setPreview({ item, token, blob, error: false });
    } catch { if (token === previewSeq.current && mounted.current) setPreview({ item, token, blob: null, error: true }); }
  };
  const remove = async (item: Item) => {
    const description = item.cloud && item.localId ? "המסמך יוסר מהרשימה בענן וגם מהמכשיר." : item.cloud ? "המסמך יוסר מהרשימה בענן." : "העותק המקומי יימחק מהמכשיר.";
    if (!await confirm({ title: "מחיקת מסמך", description, confirmLabel: "מחיקה", destructive: true })) return;
    try {
      if (item.cloud) {
        await assertOwner();
        const { error } = await supabase.from("documents").update({ is_deleted: true, deleted_at: new Date().toISOString() }).eq("id", item.id);
        if (error) throw error;
      }
      if (item.localId) await removeDeviceDocument(ownerId, item.localId);
      toast.success("המסמך הוסר");
    } catch { toast.error("לא ניתן למחוק את המסמך"); } finally { void reload(); }
  };
  const docs = mergeDocuments(cloud, local);
  const filtered = docs.filter(doc => !filter || doc.category === filter);
  const localUsage = local.reduce((n,d) => n + d.file_size, 0);
  const cloudUsage = cloud.reduce((n,d) => n + (d.file_size || 0), 0);
  return <div dir="rtl" className="mx-auto w-full max-w-3xl px-4 pt-4 space-y-4 pb-5">
    <div className="flex gap-3 items-center">
      <button onClick={() => navigate(-1)} aria-label="חזרה" className="rounded-full border bg-white p-2"><ArrowRight size={20}/></button>
      <h1 className="text-xl font-bold text-[#193e32]">המסמכים שלי</h1>
    </div>
    <div className="grid grid-cols-2 gap-3">
      <div className={card + " p-3"}><span className="flex gap-2 text-sm items-center"><Smartphone size={17}/> במכשיר</span><p className="text-sm font-bold mt-2" dir="ltr">{formatDocumentSize(localUsage)} / 100 MB</p><div className="bg-[#e4e4db] h-1.5 rounded-full mt-2"><div className="bg-[#31594b] h-full rounded-full" style={{width:Math.min(100,localUsage/DEVICE_LIMIT*100)+"%"}}/></div></div>
      <div className={card + " p-3"}><span className="flex gap-2 text-sm items-center"><Cloud size={17}/> בענן</span><p className="text-sm font-bold mt-2" dir="ltr">{formatDocumentSize(cloudUsage)}</p><p className="text-xs text-muted-foreground mt-1">מסמכים ברשימה</p></div>
    </div>
    <div className={card + " p-4 space-y-3"}>
      <h2 className="font-semibold">הוספת מסמך</h2>
      <label className="block text-xs text-muted-foreground" htmlFor="doc-category">סוג המסמך</label>
      <select id="doc-category" className="w-full rounded-lg border bg-white p-2.5 text-sm" value={category} onChange={e=>setCategory(e.target.value)}>{CATEGORIES.map(c=><option key={c.value} value={c.value}>{c.label}</option>)}</select>
      <p className="text-sm font-medium">איפה לשמור?</p>
      <div className="grid grid-cols-3 gap-2">{([["device","במכשיר"],["cloud","בענן"],["both","בשניהם"]] as const).map(([value,label])=><button key={value} aria-pressed={destination===value} className={chip(destination===value)} onClick={()=>setDestination(value)}>{label}</button>)}</div>
      <p className="text-xs text-muted-foreground leading-relaxed">{destination==="device" ? "זמין במכשיר ובדפדפן הזה בלבד, ללא העלאה לענן. מומלץ לייצא גיבוי לקבצים." : destination==="cloud" ? "גישה בחשבון ממכשירים נוספים; הקובץ נטען רק בפתיחה." : "עותק בענן ועותק מקומי באותו מכשיר ודפדפן."}</p>
      <input ref={input} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx" onChange={handleUpload} hidden />
      <button disabled={busy} onClick={()=>input.current?.click()} className="w-full rounded-xl bg-[#31594b] text-white font-semibold p-3 flex gap-2 items-center justify-center disabled:opacity-60">{busy?<Loader2 className="animate-spin" size={18}/>:<Plus size={18}/>} {busy?"שומר…":"בחירת קובץ"}</button>
    </div>
    <div className="flex gap-2 flex-wrap"><button className={chip(!filter)} onClick={()=>setFilter("")}>הכל ({docs.length})</button>{CATEGORIES.filter(c=>docs.some(d=>d.category===c.value)).map(c=><button key={c.value} className={chip(filter===c.value)} onClick={()=>setFilter(c.value)}>{c.label}</button>)}</div>
    {(cloudError || localError) && <div className="rounded-xl border p-3 text-sm flex justify-between gap-2"><span>{cloudError?"מסמכי הענן אינם זמינים כרגע. ":""}{localError?"האחסון במכשיר אינו זמין.":""}</span><button className="underline shrink-0" onClick={()=>void reload()}>נסה שוב</button></div>}
    {loading && !docs.length ? <p className="text-center p-5 text-sm">טוען מסמכים…</p> : !filtered.length ? <div className="text-center p-8 text-muted-foreground"><FolderOpen className="mx-auto mb-3"/> {cloudError || localError ? "לא ניתן להציג את כל המסמכים כרגע" : "אין מסמכים להצגה"}</div> : filtered.map(item=><div key={(item.cloud?"cloud:":"local:")+item.id} className={card+" flex items-center gap-2 p-3"}>
      <button className="flex items-center gap-3 min-w-0 flex-1 text-right" onClick={()=>void open(item)}><FileText className="shrink-0 text-[#31594b]" size={24}/><span className="min-w-0"><span className="block truncate font-semibold text-sm">{item.file_name}</span><span className="flex flex-wrap gap-2 mt-1 text-xs text-muted-foreground"><span>{formatDocumentSize(item.file_size)}</span>{item.cloud&&<span>בענן</span>}{item.localId&&<span>במכשיר</span>}</span></span></button>
      <button onClick={()=>void remove(item)} className="p-2 text-[#9e4444]" aria-label="מחיקת מסמך"><Trash2 size={17}/></button>
    </div>)}
    {preview&&<DocumentPreview key={preview.token} name={preview.item.file_name} blob={preview.blob} error={preview.error} onClose={()=>{++previewSeq.current;setPreview(null);}} onRetry={()=>void open(preview.item)} onSave={preview.item.cloud&&!preview.item.localId&&preview.blob?async()=>{await putDeviceDocument(ownerId,preview.item,preview.blob!,preview.item.id);void reload();}:undefined}/>}
  </div>;
}
