import { useEffect, useRef, useState } from "react";
import type { DocumentItem } from "./DocumentFolderView";

// No permanent thumbnail copies or cloud transforms. Limit concurrent downloads.
let running = 0;
const queue: (() => void)[] = [];
function schedule(task: () => Promise<void>) {
  const run = () => { running++; void task().finally(() => { running--; queue.shift()?.(); }); };
  if (running < 2) run(); else queue.push(run);
}

async function smallPreview(blob: Blob): Promise<Blob> {
  if (typeof createImageBitmap !== "function") return blob;
  try {
    const bitmap = await createImageBitmap(blob);
    try {
      const scale = Math.min(1, 480 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) return blob;
      context.fillStyle = "#fffdf8";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return await new Promise<Blob>(resolve => canvas.toBlob(value => resolve(value || blob), "image/jpeg", .78));
    } finally { bitmap.close(); }
  } catch { return blob; }
}

export function DocumentImageThumbnail({item, loadImage}: {item: DocumentItem; loadImage: (item: DocumentItem) => Promise<Blob>}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    let started = false;
    let objectUrl: string | undefined;
    let observer: IntersectionObserver | undefined;
    setUrl(null);
    const start = () => {
      if (started) return;
      started = true;
      observer?.disconnect();
      schedule(async () => {
        if (!active) return;
        try {
          const blob = await smallPreview(await loadImage(item));
          if (!active) return;
          objectUrl = URL.createObjectURL(blob);
          setUrl(objectUrl);
        } catch { /* keep the original file type artwork */ }
      });
    };
    if (typeof IntersectionObserver === "undefined") start();
    else if (ref.current) {
      observer = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) start(); });
      observer.observe(ref.current);
    }
    return () => { active = false; observer?.disconnect(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [item, loadImage]);
  return <span ref={ref} className="absolute inset-0 pointer-events-none">
    {url && <img src={url} alt="" decoding="async" className="w-full h-full object-contain bg-[#f5f4ec]" onError={() => setUrl(null)}/>}
  </span>;
}
