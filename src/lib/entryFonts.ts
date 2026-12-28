export async function warmEntryFonts(doc: Document = document, budgetMs = 250): Promise<void> {
  if (!doc.fonts?.load) return;
  const sample = doc.documentElement.lang === "ar" ? "GroupBuild العربية" : doc.documentElement.lang === "en" ? "GroupBuild" : "GroupBuild אבג";
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      Promise.all([400, 600, 700, 800, 900].map(weight => doc.fonts.load(`${weight} 16px Heebo`, sample))),
      new Promise<void>(resolve => { timeout = setTimeout(resolve, budgetMs); }),
    ]);
  } catch { /* Keep the fallback font if the network fails. */ }
  finally { if (timeout !== undefined) clearTimeout(timeout); }
}
