/** Shared visual tokens for supplier workspace screens — Premium 3D. */
export const SUPPLIER = {
  /** Aligns with --page-bg premium token */
  pageBg: "#E6ECEC",
  green: "#08785D",
  greenDark: "#00432C",
  greenSoft: "#E8F5F1",
  ink: "#111B23",
  muted: "#657278",
  line: "#D5DED9",
  card:
    "rounded-[18px] border border-white/85 shadow-[0_7px_10px_-4px_rgba(38,75,66,.24),0_3px_5px_rgba(31,56,49,.10),inset_0_2px_3px_rgba(255,255,255,.98)] bg-[linear-gradient(145deg,#F8FAFA_0%,#EEF1F1_48%,#E2E7E7_100%)]",
  cardPad:
    "rounded-[18px] border border-white/85 shadow-[0_7px_10px_-4px_rgba(38,75,66,.24),0_3px_5px_rgba(31,56,49,.10),inset_0_2px_3px_rgba(255,255,255,.98)] bg-[linear-gradient(145deg,#F8FAFA_0%,#EEF1F1_48%,#E2E7E7_100%)] p-5",
  btnPrimary:
    "h-12 rounded-2xl bg-[#08785D] hover:bg-[#00432C] text-white font-bold inline-flex items-center justify-center gap-2 active:scale-[0.97] transition shadow-[0_5px_9px_rgba(0,67,44,.28),0_0_8px_rgba(0,255,170,.15)]",
  btnInk:
    "h-12 rounded-2xl bg-[#111B23] hover:bg-black text-white font-bold inline-flex items-center justify-center gap-2 active:scale-[0.97] transition",
  btnSecondary:
    "h-11 rounded-2xl bg-white border border-[#08785D]/35 text-[#08785D] font-bold inline-flex items-center justify-center gap-2 active:scale-[0.97] transition",
  btnGhost:
    "h-11 rounded-2xl bg-white border border-[#D5DED9] text-[#111B23] font-bold inline-flex items-center justify-center gap-2 active:scale-[0.97] transition",
  input:
    "h-12 rounded-2xl bg-white border border-[#D5DED9] focus-visible:border-[#08785D]",
} as const;
