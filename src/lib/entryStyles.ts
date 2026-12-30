// The production HTML preloads the entry stylesheet without blocking the
// first paint. React takes over only when that stylesheet is usable.
export function waitForEntryStyles(doc: Document = document, timeoutMs = 15000): Promise<void> {
  const links = Array.from(doc.querySelectorAll<HTMLLinkElement>("link[data-gb-entry-style]"));
  return Promise.all(links.map(link => new Promise<void>((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer);
      link.removeEventListener("load", ready);
      link.removeEventListener("error", failed);
    };
    const ready = () => {
      cleanup();
      link.media = "all";
      resolve();
    };
    const failed = () => {
      cleanup();
      reject(new Error("Entry stylesheet could not load"));
    };
    const timer = setTimeout(failed, timeoutMs);
    link.addEventListener("load", ready);
    link.addEventListener("error", failed);
    if (link.sheet) ready();
  }))).then(() => undefined);
}

