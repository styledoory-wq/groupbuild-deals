import { ArrowLeft, Camera, CheckCircle2, ChevronLeft, Cloud, FileText, Files, FolderOpen, Image, PencilRuler, SearchX, Smartphone, Trash2 } from "lucide-react";
import { documentMime, formatDocumentSize, mergeDocuments } from "@/lib/deviceDocuments";

export const DOCUMENT_FOLDERS = [
  { value: "plans", label: "תוכניות בנייה", icon: PencilRuler, tint: "#e4ece3", ink: "#365d47" },
  { value: "approvals", label: "אישורים", icon: CheckCircle2, tint: "#efe8d5", ink: "#856d3e" },
  { value: "contracts", label: "חוזים", icon: FileText, tint: "#e5ebdf", ink: "#365d47" },
  { value: "photos", label: "תמונות", icon: Camera, tint: "#ede5d9", ink: "#816c50" },
  { value: "general", label: "מסמכים כלליים", icon: FolderOpen, tint: "#e4ece3", ink: "#365d47" },
] as const;
const ALL_FOLDER = { value: "all", label: "כל המסמכים", icon: Files, tint: "#e9e6dd", ink: "#526253" };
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
      return <button key={folder.value} type="button" onClick={() => onOpen(folder.value)} className="group relative min-h-[142px] sm:min-h-[158px] rounded-[20px] bg-[#fffdf8] border border-[#e2ded3] shadow-[0_3px_12px_#293d2c08] px-4 pt-4 pb-3 text-right flex flex-col items-start transition-colors hover:border-[#93a596] focus-visible:ring-2 focus-visible:ring-[#31594b] overflow-hidden">
        <span className="relative flex items-center justify-center w-[64px] h-[50px] mb-3" aria-hidden="true">
          <span className="absolute right-[3px] top-0 w-[29px] h-[14px] rounded-t-[7px]" style={{ background: folder.tint, border: "1px solid #405b4020" }}/>
          <span className="absolute inset-x-0 top-[8px] bottom-0 rounded-[9px] shadow-[0_4px_7px_#283d2e0d]" style={{background: folder.tint, border: "1px solid #405b4020"}}/>
          <span className="absolute left-1.5 right-1.5 top-[5px] h-[5px] rounded-t bg-white/70" />
          <Icon size={24} strokeWidth={1.65} className="relative mt-2" style={{color:folder.ink}}/>
        </span>
        <span className="text-[15px] sm:text-base leading-tight font-semibold text-[#213f32]">{folder.label}</span>
        <span className="text-[12px] text-[#758076] mt-1">{countText}</span>
        <ChevronLeft size={17} strokeWidth={1.7} className="absolute left-3 bottom-4 text-[#91a096]" aria-hidden="true"/>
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
