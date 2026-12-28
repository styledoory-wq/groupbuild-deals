export const DEVICE_LIMIT = 100 * 1024 * 1024;
export const FILE_LIMIT = 20 * 1024 * 1024;

export interface DocumentRow {
  id: string;
  file_name: string;
  category: string;
  file_size: number | null;
  created_at: string;
  file_url?: string;
}
export interface DeviceDocument extends DocumentRow {
  ownerId: string;
  key: string;
  cloudId?: string;
  file_size: number;
}
export const documentMime = (name: string) => ({
  pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png",
  webp: "image/webp", doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}[name.split(".").pop()?.toLowerCase() || ""] || "");

export function formatDocumentSize(bytes: number | null) {
  if (bytes == null) return "";
  return bytes < 1024 ? bytes + " B" : bytes < 1048576 ? Math.round(bytes / 1024) + " KB" : (bytes / 1048576).toFixed(1) + " MB";
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("groupbuild-device-documents-v1", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("meta", { keyPath: "key" }).createIndex("owner", "ownerId");
      request.result.createObjectStore("files");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("אחסון במכשיר אינו זמין כרגע"));
  });
}
function read<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
function complete(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = tx.onerror = () => reject(tx.error || new Error("לא ניתן לשמור במכשיר"));
  });
}
export async function listDeviceDocuments(ownerId: string): Promise<DeviceDocument[]> {
  const db = await openDb();
  try {
    return await read(db.transaction("meta").objectStore("meta").index("owner").getAll(ownerId));
  } finally { db.close(); }
}
export async function readDeviceDocument(ownerId: string, id: string): Promise<Blob | undefined> {
  const db = await openDb();
  try { return await read(db.transaction("files").objectStore("files").get(ownerId + ":" + id)); }
  finally { db.close(); }
}

export async function putDeviceDocument(ownerId: string, doc: DocumentRow, blob: Blob, cloudId?: string) {
  const id = doc.id;
  const key = ownerId + ":" + id;
  const db = await openDb();
  try {
    const tx = db.transaction(["meta", "files"], "readwrite");
    const done = complete(tx);
    const store = tx.objectStore("meta");
    const request = store.index("owner").getAll(ownerId);
    let overLimit = false;
    request.onsuccess = () => {
      const records = request.result as DeviceDocument[];
      if (records.filter(r => r.key !== key).reduce((n, r) => n + r.file_size, 0) + blob.size > DEVICE_LIMIT) {
        overLimit = true; tx.abort(); return;
      }
      store.put({ key, id, ownerId, cloudId, file_name: doc.file_name, category: doc.category, created_at: doc.created_at, file_size: blob.size } satisfies DeviceDocument);
      tx.objectStore("files").put(blob, key);
    };
    try { await done; }
    catch (error) { if (overLimit) throw new Error("מכסת האחסון במכשיר (100 MB) מלאה"); throw error; }
  } finally { db.close(); }
}
export async function removeDeviceDocument(ownerId: string, id: string) {
  const db = await openDb();
  try {
    const tx = db.transaction(["meta", "files"], "readwrite");
    const done = complete(tx);
    const key = ownerId + ":" + id;
    tx.objectStore("meta").delete(key);
    tx.objectStore("files").delete(key);
    await done;
  } finally { db.close(); }
}
export function mergeDocuments(cloud: DocumentRow[], local: DeviceDocument[]) {
  const result = cloud.map(doc => ({ ...doc, localId: local.find(r => r.cloudId === doc.id)?.id, cloud: true }));
  const cloudIds = new Set(cloud.map(doc => doc.id));
  return [...result, ...local.filter(r => !r.cloudId || !cloudIds.has(r.cloudId)).map(r => ({ ...r, localId: r.id, cloud: false }))]
    .sort((a,b) => b.created_at.localeCompare(a.created_at));
}

export async function exportDocument(blob: Blob, name: string) {
  const file = new File([blob], name, { type: documentMime(name) || blob.type });
  if (navigator.share && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title: name });
    return;
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url; link.download = name;
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
