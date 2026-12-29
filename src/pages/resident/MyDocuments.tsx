import "@/styles/resident-refinement.css";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Cloud, HardDrive, Loader2, Plus, Search, Smartphone, X } from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { useNavigate, useSearchParams } from "react-router-dom";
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

import { DOCUMENT_FOLDERS, DocumentFolderGrid, DocumentFileList, folderForCategory, folderLabel, fileCount } from "@/components/resident/DocumentFolderView";
type Item = ReturnType<typeof mergeDocuments>[number];
type Destination = "device" | "cloud" | "both";
const chip = (active: boolean) => "rounded-full border px-3 py-2 text-xs font-medium " + (active ? "border-[#31594b] bg-[#31594b] text-white" : "border-[#dedbd1] bg-white text-[#42574c]");

export default function MyDocuments() {
  const { t: tr, dir: localeDir } = useLocale();
  const { user, authReady } = useApp();
  return <MobileShell>
    {authReady && user ? <DocumentLibrary key={user.id} ownerId={user.id}/> : <p className="p-8 text-center">{authReady ? tr("יש להתחבר כדי לגשת למסמכים.") : tr("טוען…")}</p>}
    <BottomNav role="resident" />
  </MobileShell>;
}

function DocumentLibrary({ ownerId }: { ownerId: string }) {
  const { t: tr, dir: localeDir } = useLocale();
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
  const [params, setParams] = useSearchParams();
  const folderParam = params.get("folder") || "";
  const folder = folderParam === "all" || DOCUMENT_FOLDERS.some(f => f.value === folderParam) ? folderParam : "";
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const setFolder = (value: string, replace = false) => {
    const next = new URLSearchParams(params);
    if (value) next.set("folder", value); else next.delete("folder");
    setSearch(""); setParams(next, { replace });
  };
  const showAdd = () => { setCategory(folder && folder !== "all" ? folder : "general"); setAddOpen(true); };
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
      const rows = await withRequestTimeout((async () => {
        await assertOwner();
        if (!active()) return [];
        const pid = await resolveMyProjectId(ownerId);
        if (!active()) return [];
        const query = supabase.from("documents").select("id,file_name,file_url,category,file_size,created_at").eq("is_deleted", false).order("created_at", { ascending: false });
        const { data, error } = await (pid ? query.or("project_id.eq." + pid + ",and(user_id.eq." + ownerId + ",project_id.is.null)") : query.eq("user_id", ownerId));
        if (error) throw error;
        return data || [];
      })(), 10_000);
      if (active()) { setCloud(rows); setCloudError(false); }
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
    if (!mime) { toast.error(tr("ניתן לשמור PDF, תמונות ומסמכי Word")); return; }
    if (!file.size || file.size > FILE_LIMIT) { toast.error(tr("גודל קובץ נתמך: עד 20 MB")); return; }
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
      toast.success(tr("המסמך נשמר"));
    } catch (e) {
      toast.error(cloudSaved ? "המסמך נשמר בענן; הסנכרון המקומי לא הושלם" : localSaved ? "נשמר במכשיר, אך השמירה בענן נכשלה" : e instanceof Error ? e.message : "לא ניתן לשמור את המסמך");
    } finally { if (mounted.current) {
      setBusy(false);
      // A partial save also remains discoverable; avoid inviting a duplicate upload.
      if (localSaved || cloudSaved) {
        setAddOpen(false);
        setFolder(category);
      }
      void reload();
    } }
  };
  const loadDocumentBlob = useCallback(async (item: Item) => {
      let blob = item.localId ? await withRequestTimeout(readDeviceDocument(ownerId, item.localId), 5000).catch(() => undefined) : undefined;
      if (!blob && item.cloud && item.file_url) {
        await assertOwner();
        const { data, error } = await withRequestTimeout(supabase.storage.from("resident-documents").download(item.file_url));
        if (error) throw error;
        blob = data;
      }
      if (!blob) throw new Error("הקובץ אינו זמין");
      return blob;
  }, [ownerId, assertOwner]);
  const open = async (item: Item) => {
    const token = ++previewSeq.current;
    setPreview({ item, token, blob: null, error: false });
    try {
      const blob = await loadDocumentBlob(item);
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
      toast.success(tr("המסמך הוסר"));
    } catch { toast.error(tr("לא ניתן למחוק את המסמך")); } finally { void reload(); }
  };
  const docs = useMemo(() => mergeDocuments(cloud, local), [cloud, local]);
  const searching = !!search.trim();
  const visible = docs.filter(doc => (!folder || folder === "all" || folderForCategory(doc.category) === folder)
    && (!searching || doc.file_name.toLocaleLowerCase("he").includes(search.trim().toLocaleLowerCase("he"))));
  const localUsage = local.reduce((n,d) => n + d.file_size, 0);
  const cloudUsage = cloud.reduce((n,d) => n + (d.file_size || 0), 0);
  const incomplete = cloudError || localError;
  return <div dir={localeDir} className="mx-auto w-full max-w-3xl lg:max-w-5xl px-4 lg:px-6 pt-4 lg:pt-7 pb-8 space-y-4 lg:space-y-5">
    <header className="flex items-center gap-2.5 rounded-[20px] px-3 py-4 border border-[#b8a16d]/60 bg-gradient-to-br from-[#315b47] to-[#193e2e] shadow-[0_5px_14px_#244a3a20] sm:px-5">
      <button onClick={() => folder ? setFolder("", true) : navigate(-1)} aria-label={folder ? tr("חזרה לתיקיות") : tr("חזרה")} className="shrink-0 rounded-full border border-white/25 bg-white/10 w-9 h-9 grid place-items-center text-white"><ArrowRight size={20}/></button>
      <div className="min-w-0 flex-1">
        <h1 className="text-[20px] sm:text-[22px] font-bold leading-tight text-[#fffdf5]">{folder ? tr(folderLabel(folder)) : tr("המסמכים שלי")}</h1>
        <p className="text-xs text-[#e1e8df] mt-1">{loading && !docs.length ? tr("טוען…") : (folder ? visible.length : docs.length) === 1 ? tr("מסמך אחד") : `${folder ? visible.length : docs.length} ${tr("מסמכים")}`}</p>
      </div>
      <button onClick={showAdd} className="shrink-0 flex items-center gap-1 rounded-xl bg-[#f1e8d3] text-[#234b39] text-sm font-semibold min-h-11 px-3 shadow-[0_2px_5px_#142e2440]"><Plus size={19}/> {tr("חדש")}</button>
    </header>

    <div className="flex items-center gap-2.5 bg-[#fffdf8] border border-[#e2ded3] rounded-xl px-3.5 min-h-12 shadow-sm">
      <Search size={19} strokeWidth={1.7} className="text-[#748075] shrink-0"/>
      <input aria-label={tr("חיפוש מסמכים")} type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder={folder ? tr("חיפוש בתיקייה") : tr("חיפוש מסמך…")} className="w-full min-w-0 bg-transparent outline-none text-sm py-3 placeholder:text-[#8a9188] [&::-webkit-search-cancel-button]:appearance-none"/>
      {search && <button onClick={()=>setSearch("")} aria-label={tr("ניקוי חיפוש")} className="p-1 text-[#748075]"><X size={16}/></button>}
    </div>

    {incomplete && <div className="rounded-xl border border-[#e2ded3] p-3 text-sm flex justify-between gap-2"><span>{cloudError?"מסמכי הענן אינם זמינים כרגע. ":""}{localError?"האחסון במכשיר אינו זמין.":""}</span><button className="underline shrink-0" onClick={()=>void reload()}>{tr("נסה שוב")}</button></div>}
    {!folder && !searching ? <>
      <div className="flex items-center justify-between"><h2 className="font-semibold text-[#214536] text-[17px] border-r-[3px] border-[#bd9c5b] pr-2.5">התיקיות שלי</h2></div>
      <DocumentFolderGrid docs={docs} loading={loading} incomplete={incomplete} onOpen={setFolder}/>
    </> : <DocumentFileList docs={visible} loading={loading} incomplete={incomplete} searching={searching} loadImage={loadDocumentBlob} onOpen={item=>void open(item)} onRemove={item=>void remove(item)} onAdd={showAdd}/>}

    {!folder && !searching && <section aria-label={tr("אחסון מסמכים")} className="rounded-2xl bg-[#fffdf8] border border-[#dedfd4] p-4 space-y-3 shadow-sm">
      <h2 className="flex gap-2 items-center text-sm font-semibold text-[#31594b]"><HardDrive size={17}/> {tr("אחסון מסמכים")}</h2>
      <div className="flex items-center justify-between text-xs text-[#657568]"><span className="inline-flex gap-2 items-center"><Smartphone size={15}/> {tr("במכשיר")}</span><span dir="ltr" className="font-medium">{localError ? "—" : formatDocumentSize(localUsage)+" / 100 MB"}</span></div>
      <div className="h-1.5 bg-[#e4e4db] rounded-full overflow-hidden" role="progressbar" aria-label={tr("אחסון במכשיר")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round(localUsage/DEVICE_LIMIT*100))}><div className="h-full rounded-full bg-[#527660]" style={{width:Math.min(100,localUsage/DEVICE_LIMIT*100)+"%"}}/></div>
      <div className="flex items-center justify-between text-xs text-[#657568] border-t border-[#e9e8df] pt-2.5"><span className="inline-flex gap-2 items-center"><Cloud size={16}/> {tr("בענן")}</span><span dir="ltr" className="font-medium">{cloudError ? "—" : formatDocumentSize(cloudUsage)}</span></div>
    </section>}

    <Dialog.Root open={addOpen} onOpenChange={next => { if (!busy) setAddOpen(next); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[140] bg-black/35"/>
        <Dialog.Content dir={localeDir} className="gb-document-add-sheet fixed z-[150] inset-x-0 bottom-0 max-h-[90dvh] overflow-auto bg-[#fffdf8] rounded-t-[24px] p-4 pb-[max(20px,env(safe-area-inset-bottom))] shadow-xl sm:inset-x-auto sm:left-1/2 sm:top-1/2 sm:bottom-auto sm:-translate-x-1/2 sm:-translate-y-1/2 sm:w-[min(440px,calc(100vw-32px))] sm:rounded-[24px] space-y-3">
          <div className="flex items-center justify-between gap-3"><Dialog.Title className="font-semibold text-[19px] text-[#193e32]">{tr("הוספת מסמך")}</Dialog.Title><Dialog.Close disabled={busy} aria-label="סגירה" className="p-2 rounded-full text-[#657568]"><X size={21}/></Dialog.Close></div>
          <Dialog.Description className="sr-only">בחירת תיקייה ומקום שמירה למסמך חדש</Dialog.Description>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-[#31594b]" htmlFor="doc-category">תיקייה</label>
            <select id="doc-category" disabled={busy} className="w-full rounded-xl border border-[#e2ded3] bg-white px-3 min-h-12 text-sm text-start" value={category} onChange={e=>setCategory(e.target.value)}>{DOCUMENT_FOLDERS.map(c=><option key={c.value} value={c.value}>{tr(c.label)}</option>)}</select>
          </div>
          <div className="space-y-2"><p className="text-sm font-medium text-[#31594b]">{tr("איפה לשמור?")}</p>
            <div className="grid grid-cols-3 gap-2">{([["device","במכשיר"],["cloud","בענן"],["both","בשניהם"]] as const).map(([value,label])=><button disabled={busy} key={value} aria-pressed={destination===value} className={chip(destination===value) + " min-h-11 flex flex-col items-center justify-center gap-1"} onClick={()=>setDestination(value)}>{value === "device" ? <Smartphone size={18}/> : value === "cloud" ? <Cloud size={18}/> : <HardDrive size={18}/>} {tr(label)}</button>)}</div>
            <p className="text-[13px] text-[#59685e] leading-relaxed text-start min-h-[40px]">{destination==="device" ? tr("זמין במכשיר ובדפדפן הזה בלבד, ללא העלאה לענן. מומלץ לייצא גיבוי לקבצים.") : destination==="cloud" ? tr("גישה בחשבון ממכשירים נוספים; הקובץ נטען רק בפתיחה.") : tr("עותק בענן ועותק מקומי באותו מכשיר ודפדפן.")}</p>
          </div>
          <input ref={input} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx" onChange={handleUpload} hidden/>
          <button disabled={busy} onClick={()=>input.current?.click()} className="w-full rounded-xl bg-[#19503e] text-white font-semibold min-h-12 px-3 flex gap-2 items-center justify-center disabled:opacity-60">{busy?<Loader2 className="animate-spin" size={18}/>:<Plus size={18}/>} {busy?tr("שומר…"):tr("בחירת קובץ")}</button>
          <p className="text-[11px] text-center text-[#758076]"><bdi dir="ltr">PDF, Word</bdi> ותמונות · עד <bdi dir="ltr">20 MB</bdi> לקובץ</p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
    {preview&&<DocumentPreview key={preview.token} name={preview.item.file_name} blob={preview.blob} error={preview.error} onClose={()=>{++previewSeq.current;setPreview(null);}} onRetry={()=>void open(preview.item)} onSave={preview.item.cloud&&!preview.item.localId&&preview.blob?async()=>{await putDeviceDocument(ownerId,preview.item,preview.blob!,preview.item.id);void reload();}:undefined}/>}
  </div>;
}
