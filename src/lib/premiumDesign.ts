/**
 * GroupBuild Premium 3D Design System
 * Soft neumorphism + glassmorphism + luxury depth.
 * Brand colors preserved — emerald #0E6B5A / mint #34A88E / cream surface.
 *
 * Pilot scope: Categories page first. Expand to other screens after approval.
 */

export const PREMIUM = {
  brand: "#0E6B5A",
  brandLight: "#34A88E",
  brandDeep: "#0A5547",
  brandTint: "rgba(14,107,90,0.10)",
  brandTintStrong: "rgba(14,107,90,0.16)",
  ink: "#0F172A",
  inkSoft: "#334155",
  muted: "#64748B",
  surface: "#F3F0EA",
  surfaceAlt: "#EDE8DF",
  card: "#FFFFFF",
  glass: "rgba(255,255,255,0.72)",
  glassStrong: "rgba(255,255,255,0.88)",
  highlight: "rgba(255,255,255,0.92)",
  rim: "rgba(255,255,255,0.65)",
  radius: {
    sm: 14,
    md: 20,
    lg: 26,
    xl: 32,
    pill: 999,
  },
  shadow: {
    /** Soft emboss resting on cream */
    neuOut:
      "8px 8px 18px rgba(163,149,125,0.28), -6px -6px 16px rgba(255,255,255,0.90), inset 0 1px 0 rgba(255,255,255,0.85)",
    /** Pressed / inset well */
    neuIn:
      "inset 5px 5px 12px rgba(163,149,125,0.22), inset -4px -4px 10px rgba(255,255,255,0.85)",
    /** Floating glass card */
    glass:
      "0 18px 40px -18px rgba(15,23,42,0.22), 0 4px 14px -6px rgba(14,107,90,0.12), inset 0 1px 0 rgba(255,255,255,0.85)",
    /** Elevated 3D tile */
    tile:
      "0 14px 28px -14px rgba(15,23,42,0.20), 0 4px 10px -4px rgba(14,107,90,0.14), inset 0 1px 0 rgba(255,255,255,0.95)",
    /** Active brand glow (subtle, not neon) */
    brandActive:
      "0 14px 30px -12px rgba(14,107,90,0.45), 0 2px 0 rgba(255,255,255,0.35) inset, 0 -1px 0 rgba(10,85,71,0.25) inset",
    /** Floating dock */
    dock:
      "0 22px 48px -20px rgba(15,23,42,0.28), 0 8px 18px -10px rgba(14,107,90,0.16), inset 0 1px 0 rgba(255,255,255,0.95)",
  },
  grad: {
    page: "radial-gradient(ellipse 120% 80% at 50% -10%, rgba(52,168,142,0.14) 0%, transparent 55%), linear-gradient(180deg, #F7F5F0 0%, #EFEAE0 48%, #E8E2D6 100%)",
    brand: "linear-gradient(145deg, #34A88E 0%, #0E6B5A 55%, #0A5547 100%)",
    brandSoft: "linear-gradient(160deg, rgba(52,168,142,0.22) 0%, rgba(14,107,90,0.08) 100%)",
    card: "linear-gradient(165deg, #FFFFFF 0%, #FBF9F5 55%, #F5F1EA 100%)",
    iconWell: "linear-gradient(145deg, #FFFFFF 0%, #EAF6F2 48%, #D8EFE7 100%)",
    glass: "linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.72) 100%)",
    specular: "linear-gradient(125deg, rgba(255,255,255,0.55) 0%, transparent 42%)",
  },
  motion: {
    press: "transform 180ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 220ms ease, filter 180ms ease",
    enter: "opacity 280ms ease, transform 320ms cubic-bezier(0.22, 1, 0.36, 1)",
  },
} as const;

export type PremiumTokens = typeof PREMIUM;
