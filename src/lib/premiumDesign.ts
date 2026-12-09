/**
 * GroupBuild Premium 3D Design System
 * Soft neumorphism + glassmorphism + glossy luxury depth.
 * Calibrated to the approved reference (shiny emerald icons, white neu cards).
 *
 * Pilot scope: Categories page first. Expand to other screens after approval.
 */

export const PREMIUM = {
  brand: "#0E6B5A",
  brandLight: "#34A88E",
  brandBright: "#4EC9A8",
  brandDeep: "#074A3E",
  brandTint: "rgba(14,107,90,0.10)",
  brandTintStrong: "rgba(14,107,90,0.18)",
  ink: "#0B1220",
  inkSoft: "#1F2937",
  muted: "#6B7280",
  surface: "#F4F6F8",
  surfaceAlt: "#E8EEF2",
  card: "#FFFFFF",
  glass: "rgba(255,255,255,0.78)",
  glassStrong: "rgba(255,255,255,0.92)",
  highlight: "rgba(255,255,255,0.95)",
  rim: "rgba(255,255,255,0.75)",
  radius: {
    sm: 16,
    md: 22,
    lg: 28,
    xl: 34,
    pill: 999,
  },
  shadow: {
    /** Classic soft neumorphism on cool gray */
    neuOut:
      "10px 10px 22px rgba(163,177,198,0.42), -8px -8px 20px rgba(255,255,255,0.95), inset 0 1px 0 rgba(255,255,255,0.9)",
    neuIn:
      "inset 6px 6px 14px rgba(163,177,198,0.35), inset -5px -5px 12px rgba(255,255,255,0.95)",
    /** Glossy floating glass */
    glass:
      "0 20px 44px -16px rgba(15,23,42,0.20), 0 6px 16px -8px rgba(14,107,90,0.14), inset 0 1px 0 rgba(255,255,255,0.95), inset 0 -1px 0 rgba(14,107,90,0.04)",
    /** Raised white tile */
    tile:
      "12px 12px 24px rgba(163,177,198,0.38), -8px -8px 18px rgba(255,255,255,1), inset 0 1px 1px rgba(255,255,255,0.98)",
    /** Glossy emerald CTA / active */
    brandActive:
      "0 16px 32px -10px rgba(14,107,90,0.55), 0 4px 10px -4px rgba(14,107,90,0.35), inset 0 2px 0 rgba(255,255,255,0.45), inset 0 -2px 0 rgba(7,74,62,0.35)",
    /** Floating dock */
    dock:
      "0 24px 50px -18px rgba(15,23,42,0.28), 0 10px 20px -12px rgba(14,107,90,0.18), inset 0 1px 0 rgba(255,255,255,0.98)",
    /** Soft under-glow for glossy icons */
    iconGlow:
      "0 10px 18px -6px rgba(14,107,90,0.45), 0 2px 6px rgba(14,107,90,0.2)",
    /**
     * Surrounding emerald illumination (selected / pressed) —
     * matches the glowing ring around the active project circle in the mock.
     */
    litRing:
      "0 0 0 3px rgba(52,168,142,0.55), 0 0 18px 4px rgba(52,168,142,0.55), 0 0 40px 10px rgba(14,107,90,0.32)",
    litTile:
      "0 0 0 2px rgba(52,168,142,0.55), 0 0 22px 6px rgba(52,168,142,0.42), 0 0 44px 14px rgba(14,107,90,0.22), 10px 10px 22px rgba(163,177,198,0.28), -8px -8px 18px rgba(255,255,255,0.95)",
  },
  grad: {
    page:
      "radial-gradient(ellipse 90% 55% at 100% 100%, rgba(52,168,142,0.16) 0%, transparent 55%), radial-gradient(ellipse 80% 50% at 0% 100%, rgba(14,107,90,0.10) 0%, transparent 50%), linear-gradient(180deg, #FFFFFF 0%, #F5F7FA 45%, #EEF2F6 100%)",
    brand:
      "linear-gradient(145deg, #5ED4B0 0%, #34A88E 28%, #0E6B5A 68%, #074A3E 100%)",
    brandSoft:
      "linear-gradient(160deg, rgba(94,212,176,0.28) 0%, rgba(14,107,90,0.08) 100%)",
    card:
      "linear-gradient(160deg, #FFFFFF 0%, #FBFCFD 55%, #F3F6F9 100%)",
    /** Glossy plastic orb for 3D icons */
    iconOrb:
      "radial-gradient(circle at 32% 28%, #7AE0C2 0%, #34A88E 32%, #0E6B5A 70%, #05362E 100%)",
    glass:
      "linear-gradient(180deg, rgba(255,255,255,0.94) 0%, rgba(255,255,255,0.70) 100%)",
    specular:
      "linear-gradient(125deg, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0.15) 38%, transparent 55%)",
    ring:
      "linear-gradient(145deg, #5ED4B0 0%, #0E6B5A 55%, #074A3E 100%)",
  },
  motion: {
    press: "transform 180ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 220ms ease, filter 180ms ease",
    enter: "opacity 280ms ease, transform 320ms cubic-bezier(0.22, 1, 0.36, 1)",
  },
} as const;

export type PremiumTokens = typeof PREMIUM;
