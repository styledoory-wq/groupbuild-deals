import { ArrowLeft, Camera, CheckCircle2, ChevronLeft, Cloud, FileText, Files, FolderOpen, Image, PencilRuler, SearchX, Smartphone, Trash2 } from "lucide-react";
import { documentMime, formatDocumentSize, mergeDocuments } from "@/lib/deviceDocuments";

export const DOCUMENT_FOLDERS = [
  { value: "plans", label: "תוכניות בנייה", icon: PencilRuler, tint: "#e0eadf", border: "#c9d9c9", light: "#639579", dark: "#286448", ink: "#244f3b" },
  { value: "approvals", label: "אישורים", icon: CheckCircle2, tint: "#f4ebd7", border: "#e4d5b5", light: "#d5b775", dark: "#ac803d", ink: "#795824" },
  { value: "contracts", label: "חוזים", icon: FileText, tint: "#e4edf0", border: "#cbdce1", light: "#87a9b5", dark: "#456e7c", ink: "#315365" },
  { value: "photos", label: "תמונות", icon: Camera, tint: "#f2e4dd", border: "#e7d3c9", light: "#cfaa92", dark: "#a26e55", ink: "#77503d" },
  { value: "general", label: "מסמכים כלליים", icon: FolderOpen, tint: "#e9ebdd", border: "#d6dbc5", light: "#a2ae83", dark: "#6a7b50", ink: "#47543a" },
] as const;
const ALL_FOLDER = { value: "all", label: "כל המסמכים", icon: Files, tint: "#244c3b", border: "#c6ad76", light: "#f0dca9", dark: "#c7a464", ink: "#f8f4e9" };
export type DocumentItem = ReturnType<typeof mergeDocuments>[number];
export function folderForCategory(category: string) {
  return DOCUMENT_FOLDERS.some(f => f.value === category) ? category : "general";
}
export function folderLabel(folder: string) {
  return DOCUMENT_FOLDERS.find(f => f.value === folder)?.label || ALL_FOLDER.label;
}
export function fileCount(count: number) {
  return count === 1 ? "מסמך אחד" : count + " מסמכים";
}

export function DocumentFolderGrid({ docs, loading, incomplete, onOpen }: {
  docs: DocumentItem[]; loading: boolean; incomplete?: boolean; onOpen: (folder: string) => void;
}) {
  return <section aria-label="תיקיות מסמכים" className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
    {[...DOCUMENT_FOLDERS, ALL_FOLDER].map(folder => {
      const count = folder.value === "all" ? docs.length : docs.filter(doc => folderForCategory(doc.category) === folder.value).length;
      const Icon = folder.icon;
      const countText = loading && !count ? "טוען…" : incomplete && !count ? "לא זמין כרגע" : fileCount(count);
      const aggregate = folder.value === "all";
      return <button key={folder.value} type="button" onClick={() => onOpen(folder.value)}
        className="group relative min-h-[139px] sm:min-h-[158px] rounded-[20px] border px-4 pt-3.5 pb-3 text-right flex flex-col items-start transition-[transform,box-shadow] active:scale-[0.98] hover:shadow-md focus-visible:ring-2 focus-visible:ring-[#31594b] focus-visible:ring-offset-2 overflow-hidden"
        style={{
          background: aggregate ? "linear-gradient(145deg,#315b47 0%,#193e2e 100%)" : `linear-gradient(145deg,#fffdf8 12%,${folder.tint} 100%)`,
          borderColor: folder.border,
          boxShadow: aggregate ? "0 5px 13px #193e2e29,inset 0 1px 0 #ffffff26" : "0 4px 12px #273d2910,inset 0 1px 0 #ffffffb3",
        }}>
        <span className="relative flex items-center justify-center w-[79px] h-[59px] mb-2.5" aria-hidden="true">
          <span className="absolute inset-x-1 top-[6px] bottom-0 rounded-[10px] shadow-[0_5px_8px_#1b302629]" style={{ background: folder.dark }}/>
          <span className="absolute right-1 top-[1px] w-[34px] h-[15px] rounded-t-[7px]" style={{background: folder.dark}}/>
          <span className="absolute left-[10px] right-[9px] top-[5px] h-[18px] rounded-[4px] border border-white/65 bg-[#fdfbf4] shadow-sm -rotate-3"/>
          <span className="absolute inset-x-0 top-[16px] bottom-[1px] rounded-[9px] border border-white/30 shadow-[0_4px_6px_#1c352521,inset_0_1px_0_#ffffff50]" style={{ background: `linear-gradient(155deg,${folder.light},${folder.dark})` }}/>
          <span className="absolute inset-x-2 top-[20px] h-px bg-white/30 rounded-full"/>
          <Icon size={25} strokeWidth={1.7} className="relative mt-[15px]" style={{color:aggregate ? "#234b39" : folder.value === "approvals" ? "#493615" : "#fffdf8", filter: "drop-shadow(0 1px 1px #00000014)"}}/>
        </span>
        <span className="text-[15px] sm:text-base leading-tight font-semibold" style={{color:folder.ink}}>{folder.label}</span>
        <span className="text-[12px] mt-1" style={{color:aggregate ? "#d6e0d5" : folder.ink, opacity:aggregate ? 1 : .86}}>{countText}</span>
        <ChevronLeft size={17} strokeWidth={1.7} className="absolute left-3 bottom-4" style={{color:aggregate ? "#e5d3a3" : folder.ink, opacity:aggregate ? 1 : .75}} aria-hidden="true"/>
      </button>;
    })}
  </section>;
}

export function DocumentFileList({ docs, loading, incomplete, searching, onOpen, onRemove, onAdd }: {
  docs: DocumentItem[]; loading: boolean; incomplete?: boolean; searching: boolean;
  onOpen: (item: DocumentItem) => void; onRemove: (item: DocumentItem) => void; onAdd: () => void;
}) {
  if (!docs.length) {
    const Icon = searching ? SearchX : FolderOpen;
    return <div className="rounded-[20px] bg-[#fffdf8] border border-dashed border-[#d9dcd1] p-8 text-center text-[#6b766c]">
      <Icon className="mx-auto mb-3 text-[#819787]" size={38} strokeWidth={1.4}/>
      <p className="font-medium">{loading ? "טוען מסמכים…" : incomplete ? "לא ניתן להציג את כל המסמכים כרגע" : searching ? "לא נמצאו מסמכים" : "התיקייה ריקה"}</p>
      {!loading && !incomplete && !searching && <button onClick={onAdd} className="mt-3 text-[#31594b] text-sm font-semibold underline underline-offset-4">הוספת מסמך לתיקייה</button>}
    </div>;
  }
  return <div className="space-y-2">
    {docs.map(item => {
      const icon = documentMime(item.file_name).startsWith("image/") ? Image : FileText;
      const Icon = icon;
      const ext = item.file_name.includes(".") ? item.file_name.split(".").pop()?.toUpperCase() : null;
      return <div key={(item.cloud?"cloud:":"local:")+item.id} className="rounded-[16px] bg-[#fffdf8] border border-[#e2ded3] shadow-sm flex items-center gap-1.5 p-3">
        <button className="flex items-center gap-3 min-w-0 flex-1 text-right" onClick={()=>onOpen(item)}>
          <span className="shrink-0 w-11 h-12 rounded-xl bg-[#edf0e8] text-[#31594b] flex items-center justify-center flex-col gap-0.5"><Icon size={21} strokeWidth={1.7}/>{ext && <span className="text-[9px] font-semibold" dir="ltr">{ext.slice(0, 5)}</span>}</span>
          <span className="min-w-0 flex-1">
            <span className="block break-words line-clamp-2 font-semibold text-[14px] leading-5 text-[#24382f]" dir="auto">{item.file_name}</span>
            <span className="flex gap-x-2 gap-y-1 flex-wrap items-center mt-1.5 text-[11px] text-[#6d786f]">
              {item.file_size != null && <span dir="ltr">{formatDocumentSize(item.file_size)}</span>}
              {item.cloud && <span className="inline-flex gap-1 items-center"><Cloud size={13}/> בענן</span>}
              {item.localId && <span className="inline-flex gap-1 items-center"><Smartphone size={13}/> במכשיר</span>}
            </span>
          </span>
        </button>
        <button onClick={()=>onRemove(item)} className="p-2.5 rounded-lg text-[#9e5650] hover:bg-[#f7e9e6]" aria-label={"מחיקת מסמך " + item.file_name}><Trash2 size={17} strokeWidth={1.7}/></button>
        <ArrowLeft size={15} className="hidden sm:block text-[#91a096]" aria-hidden="true"/>
      </div>;
    })}
  </div>;
}
