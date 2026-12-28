import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./styles/design-tokens.css";
import "./styles/premium-cards.css";
import "./styles/premium-projects.css";
import "./styles/premium-search.css";
import "./styles/premium-dock.css";
import "./styles/reference-design.css";
// Critical path: only the body/UI Hebrew font. Urbanist/Epilogue load with BudgetPlanner.
import "@fontsource/heebo/400.css";
import "@fontsource/heebo/600.css";
import "@fontsource/heebo/700.css";
import "@fontsource/heebo/800.css";
import "@fontsource/heebo/900.css";

import { AppErrorBoundary } from "@/components/AppErrorBoundary";
import { initNative } from "@/lib/nativeInit";
import { registerServiceWorker } from "@/lib/registerSW";
import { prefetchEntryHero } from "@/lib/prefetchEntryHero";
import { waitForEntryStyles } from "@/lib/entryStyles";
import { warmEntryFonts } from "@/lib/entryFonts";

// Fire-and-forget — no-op on web, sets up keyboard handling on iOS/Android.
initNative();
// Registers /sw.js in production only (skipped in Lovable preview/dev).
registerServiceWorker();
// Start hero photo download before React paints the landing (avoids black→photo flash).
void prefetchEntryHero();

// Keep the visible static boot screen until styles are ready; never flash an
// unstyled page, even during a cold mobile launch.
void waitForEntryStyles().then(() => warmEntryFonts()).then(() => {
  createRoot(document.getElementById("root")!).render(
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>,
  );
}).catch(() => {
  const retry = document.getElementById("gb-entry-retry");
  if (retry) retry.hidden = false;
});
