/**
 * GroupBuild Premium 3D Design System
 * Soft neumorphism + glassmorphism + glossy luxury depth.
 * Calibrated to the approved reference (shiny emerald icons, white neu cards).
 *
 * Pilot scope: Categories page first. Expand to other screens after approval.
 */

export const PREMIUM = {
  /** GPT recovery spec tokens — keep in sync with design-tokens.css */
  brand: "#08785D",
  brandLight: "#3DAD91",
  brandBright: "#00FFAA",
  brandDeep: "#00432C",
  brandTint: "rgba(8,120,93,0.10)",
  brandTintStrong: "rgba(8,120,93,0.18)",
  ink: "#111B23",
  inkSoft: "#657278",
  muted: "#9BA6AD",
  surface: "#E6ECEC",
  surfaceAlt: "#E2E7E7",
  card: "#F8FAFA",
  glass: "rgba(255,255,255,0.76)",
  glassStrong: "rgba(248,250,250,0.90)",
  highlight: "rgba(255,255,255,0.95)",
  rim: "rgba(255,255,255,0.85)",
  radius: {
    sm: 16,
    md: 22,
    lg: 28,
    xl: 34,
    pill: 999,
  },
  shadow: {
    /** Soft neumorphism — lighter, matching mock */
    neuOut:
      "7px 8px 16px rgba(163,177,198,0.28), -6px -6px 14px rgba(255,255,255,0.95), inset 0 1px 0 rgba(255,255,255,0.9)",
    neuIn:
      "inset 5px 5px 12px rgba(163,177,198,0.28), inset -4px -4px 10px rgba(255,255,255,0.95)",
    glass:
      "0 14px 32px -14px rgba(15,23,42,0.16), inset 0 1px 0 rgba(255,255,255,0.9)",
    tile:
      "7px 8px 16px rgba(163,177,198,0.28), -6px -6px 14px rgba(255,255,255,0.95)",
    brandActive:
      "0 12px 24px -8px rgba(14,107,90,0.45), inset 0 1px 0 rgba(255,255,255,0.4), inset 0 -1px 0 rgba(7,74,62,0.3)",
    dock:
      "0 16px 36px -14px rgba(15,23,42,0.22), 0 4px 12px -6px rgba(14,107,90,0.1)",
    iconGlow:
      "0 8px 14px -4px rgba(14,107,90,0.35)",
    litRing:
      "0 0 0 3px rgba(52,168,142,0.7), 0 0 18px 5px rgba(52,168,142,0.5), 0 0 36px 10px rgba(14,107,90,0.28)",
    litTile:
      "0 0 0 2px rgba(52,168,142,0.55), 0 0 20px 5px rgba(52,168,142,0.4), 0 0 40px 12px rgba(14,107,90,0.2), 7px 8px 16px rgba(163,177,198,0.25)",
  },
  grad: {
    page:
      "radial-gradient(ellipse 110% 70% at 0% 108%, rgba(52,168,142,0.28) 0%, transparent 55%), radial-gradient(ellipse 90% 55% at 100% 105%, rgba(14,107,90,0.18) 0%, transparent 50%), linear-gradient(180deg, #F7F9FB 0%, #EEF2F6 48%, #E8EEF3 100%)",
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
