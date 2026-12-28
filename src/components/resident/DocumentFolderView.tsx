import { useLocale } from "@/lib/i18n/LocaleProvider";
import { DocumentImageThumbnail } from "./DocumentImageThumbnail";
import { Camera, CheckCircle2, ChevronLeft, Cloud, FileText, Files, FolderOpen, Image, MoreHorizontal, PencilRuler, SearchX, Smartphone, Trash2 } from "lucide-react";
import { documentMime, formatDocumentSize, mergeDocuments } from "@/lib/deviceDocuments";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

// One consistent folder material; categories are distinguished by their icons and labels.
const sage = { tint: "#f7f7f1", border: "#dedfd4", light: "#416f57", dark: "#214a37", ink: "#244f3b" };
export const DOCUMENT_FOLDERS = [
  { value: "plans", label: "תוכניות בנייה", icon: PencilRuler, ...sage },
  { value: "approvals", label: "אישורים", icon: CheckCircle2, ...sage },
  { value: "contracts", label: "חוזים", icon: FileText, ...sage },
  { value: "photos", label: "תמונות", icon: Camera, ...sage },
  { value: "general", label: "מסמכים כלליים", icon: FolderOpen, ...sage },
] as const;
const ALL_FOLDER = { value: "all", label: "כל המסמכים", icon: Files, ...sage };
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
  const { t: tr, dir: localeDir } = useLocale();
  return <section aria-label={tr("תיקיות מסמכים")} className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
    {[...DOCUMENT_FOLDERS, ALL_FOLDER].map(folder => {
      const count = folder.value === "all" ? docs.length : docs.filter(doc => folderForCategory(doc.category) === folder.value).length;
      const Icon = folder.icon;
      const countText = loading && !count ? tr("טוען…") : incomplete && !count ? tr("לא זמין כרגע") : count === 1 ? tr("מסמך אחד") : `${count} ${tr("מסמכים")}`;
      return <button key={folder.value} type="button" onClick={() => onOpen(folder.value)}
        className="group relative min-h-[139px] sm:min-h-[158px] lg:min-h-[170px] rounded-[20px] border px-4 pt-3.5 pb-3 lg:px-5 lg:pt-5 text-right flex flex-col items-start transition-[transform,box-shadow] active:scale-[0.98] hover:shadow-md focus-visible:ring-2 focus-visible:ring-[#31594b] focus-visible:ring-offset-2 overflow-hidden"
        style={{
          background: `linear-gradient(145deg,#fffdf8 12%,${folder.tint} 100%)`,
          borderColor: folder.border,
          boxShadow: "0 4px 12px #273d2910,inset 0 1px 0 #ffffffb3",
        }}>
        <span className="relative flex items-center justify-center w-[79px] h-[59px] mb-2.5" aria-hidden="true">
          <span className="absolute inset-x-1 top-[6px] bottom-0 rounded-[10px] shadow-[0_5px_8px_#1b302629]" style={{ background: folder.dark }}/>
          <span className="absolute right-1 top-[1px] w-[34px] h-[15px] rounded-t-[7px]" style={{background: folder.dark}}/>
          <span className="absolute left-[10px] right-[9px] top-[5px] h-[18px] rounded-[4px] border border-white/65 bg-[#fdfbf4] shadow-sm -rotate-3"/>
          <span className="absolute inset-x-0 top-[16px] bottom-[1px] rounded-[9px] border border-white/30 shadow-[0_4px_6px_#1c352521,inset_0_1px_0_#ffffff50]" style={{ background: `linear-gradient(155deg,${folder.light},${folder.dark})` }}/>
          <span className="absolute inset-x-2 top-[20px] h-px bg-white/30 rounded-full"/>
          <Icon size={25} strokeWidth={1.7} className="relative mt-[15px]" style={{color:"#fffdf8", filter: "drop-shadow(0 1px 1px #00000014)"}}/>
        </span>
        <span className="text-[15px] sm:text-base leading-tight font-semibold" style={{color:folder.ink}}>{tr(folder.label)}</span>
        <span className="text-[12px] mt-1" style={{color:"#63756a"}}>{countText}</span>
        <ChevronLeft size={17} strokeWidth={1.7} className="absolute left-3 bottom-4" style={{color:folder.ink, opacity:.65}} aria-hidden="true"/>
      </button>;
    })}
  </section>;
}

export function DocumentFileList({ docs, loading, incomplete, searching, loadImage, onOpen, onRemove, onAdd }: {
  docs: DocumentItem[]; loading: boolean; incomplete?: boolean; searching: boolean;
  loadImage?: (item: DocumentItem) => Promise<Blob>;
  onOpen: (item: DocumentItem) => void; onRemove: (item: DocumentItem) => void; onAdd: () => void;
}) {
  const { t: tr, dir: localeDir } = useLocale();
  if (!docs.length) {
    const Icon = searching ? SearchX : FolderOpen;
    return <div className="rounded-[20px] bg-[#fffdf8] border border-dashed border-[#d9dcd1] p-8 text-center text-[#6b766c]">
      <Icon className="mx-auto mb-3 text-[#819787]" size={38} strokeWidth={1.4}/>
      <p className="font-medium">{loading ? tr("טוען מסמכים…") : incomplete ? tr("לא ניתן להציג את כל המסמכים כרגע") : searching ? tr("לא נמצאו מסמכים") : tr("התיקייה ריקה")}</p>
      {!loading && !incomplete && !searching && <button onClick={onAdd} className="mt-3 text-[#31594b] text-sm font-semibold underline underline-offset-4">{tr("הוספת מסמך לתיקייה")}</button>}
    </div>;
  }
  return <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4" aria-label={tr("מסמכים בתיקייה")}>
    {docs.map(item => {
      const mime = documentMime(item.file_name);
      const isImage = mime.startsWith("image/");
      const ext = item.file_name.includes(".") ? item.file_name.split(".").pop()?.toUpperCase().slice(0, 5) : null;
      const Icon = isImage ? Image : FileText;
      // Non-image files retain their type artwork; visible image cards load a private preview.
      const colors = { tint: "#edf1eb", accent: "#527660", ink: "#31594b" };
      return <article key={(item.cloud?"cloud:":"local:")+item.id} className="relative flex flex-col min-w-0 rounded-[19px] bg-[#fffdf8] border border-[#e2ded3] shadow-[0_4px_12px_#273d2910] overflow-hidden">
        <button type="button" onClick={()=>onOpen(item)}
          className="flex flex-col flex-1 min-w-0 w-full text-right p-2.5 pb-3 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#31594b]">
          <span aria-hidden="true" className="relative w-full h-[108px] sm:h-[124px] rounded-[13px] flex justify-center items-center overflow-hidden"
            style={{background: `linear-gradient(145deg,#fffdfa 5%,${colors.tint} 100%)`}}>
            <span className="absolute bottom-3 w-[65px] h-2.5 rounded-full blur-md" style={{background:"rgba(34,59,43,.22)"}}/>
            <span className="relative w-[55px] h-[75px] rounded-[5px] -rotate-6 bg-[#e5e3da] border border-[#d3d2c9] shadow-sm translate-x-[-5px]"/>
            <span className="absolute w-[61px] h-[80px] rounded-[6px] bg-white border border-[#e3dfd4] shadow-[0_5px_10px_#39463822] flex flex-col items-center justify-center gap-1.5">
              <span className="absolute top-0 left-0 w-4 h-4 rounded-br-[4px]" style={{background:colors.tint,clipPath:"polygon(0 0,100% 100%,0 100%)"}}/>
              <Icon size={23} strokeWidth={1.5} style={{color:colors.ink}}/>
              {ext && <span dir="ltr" className="text-[10px] tracking-wider font-bold rounded-[4px] px-1.5 py-0.5 text-white" style={{background:colors.accent}}>{ext}</span>}
              <span className="w-7 h-[2px] rounded-full bg-[#e0e2dd]"/>
            </span>
            {isImage && loadImage && <DocumentImageThumbnail item={item} loadImage={loadImage}/>}
          </span>
          <span title={item.file_name} dir="auto" className="mt-3 block w-full min-h-[54px] line-clamp-3 break-words [overflow-wrap:anywhere] text-[13px] sm:text-[14px] leading-[18px] font-semibold text-[#24382f]">{item.file_name}</span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 text-[11px] text-[#66776c]">
            {item.file_size != null && <span dir="ltr">{formatDocumentSize(item.file_size)}</span>}
            {item.cloud && <span className="inline-flex gap-1 items-center"><Cloud size={13}/> {tr("בענן")}</span>}
            {item.localId && <span className="inline-flex gap-1 items-center"><Smartphone size={13}/> {tr("במכשיר")}</span>}
          </span>
          <span className="w-full border-t border-[#edece3] mt-auto pt-2.5 flex items-center justify-between text-[12px] font-semibold text-[#31594b]"><span>{tr("פתיחת מסמך")}</span><ChevronLeft size={15} strokeWidth={1.8}/></span>
        </button>
        <DropdownMenu dir={localeDir}>
          <DropdownMenuTrigger asChild>
            <button type="button" aria-label={tr("פעולות למסמך") + " " + item.file_name} title={tr("פעולות למסמך")} className="absolute top-3 left-3 w-8 h-8 rounded-full bg-[#fffdf8]/95 shadow-sm border border-[#e3e3d8] grid place-items-center text-[#31594b]"><MoreHorizontal size={19}/></button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="z-[120] rounded-xl border-[#e2ded3] bg-[#fffdf8] text-right" sideOffset={5}>
            <DropdownMenuItem onSelect={()=>onRemove(item)} className="text-[#9e5650] gap-2"><Trash2 size={16}/> {tr("מחיקת מסמך")}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </article>;
    })}
  </div>;
}
