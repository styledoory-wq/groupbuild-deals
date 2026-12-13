/** Shared visual tokens for supplier workspace screens — Premium 3D. */
export const SUPPLIER = {
  /** Aligns with --page-bg premium token */
  pageBg: "var(--page-bg)",
  green: "#31594B",
  greenDark: "#192F28",
  greenSoft: "#EAE5DC",
  ink: "#161816",
  muted: "#555952",
  line: "#D9D0C1",
  card:
    "rounded-[18px] gb-premium-surface",
  cardPad:
    "rounded-[18px] gb-premium-surface p-5",
  btnPrimary:
    "h-12 rounded-2xl gb-premium-cta text-white font-bold inline-flex items-center justify-center gap-2 active:scale-[0.97] transition",
  btnInk:
    "h-12 rounded-2xl gb-premium-cta text-white font-bold inline-flex items-center justify-center gap-2 active:scale-[0.97] transition",
  btnSecondary:
    "min-h-11 rounded-2xl gb-premium-surface text-secondary font-bold inline-flex items-center justify-center gap-2 active:scale-[0.97] transition",
  btnGhost:
    "min-h-11 rounded-2xl gb-premium-surface text-foreground font-bold inline-flex items-center justify-center gap-2 active:scale-[0.97] transition",
  input:
    "h-12 rounded-2xl bg-white border border-[#D9D0C1] focus-visible:border-[#31594B]",
} as const;
