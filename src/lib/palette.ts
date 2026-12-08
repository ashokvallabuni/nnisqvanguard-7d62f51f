/**
 * Palette constants for JS/Canvas/SVG consumers that cannot read Tailwind classes.
 * Mirrors the CSS custom properties in src/styles.css. Hex values are allowed in
 * this token file only.
 */
export const PALETTE = {
  blue: "#1E3A5F",
  blueHover: "#152C4A",
  blueBright: "#2B5B84",
  blueSoft: "#3B82F6",
  blueTint: "#EFF6FF",
  white: "#FFFFFF",
  offwhite: "#F8FAFC",
  ink: "#0F172A",
  text: "#475569",
  muted: "#475569",
  ash: "#94A3B8",
  border: "#E2E8F0",
  navy: "#0F172A",
  success: "#15803D",
  warning: "#B45309",
  danger: "#B91C1C",
} as const;

/** Enterprise Navy & Steel Blue shades for charts. */
export const CHART_COLORS = [
  PALETTE.blue,
  PALETTE.blueBright,
  PALETTE.blueSoft,
  PALETTE.ash,
  PALETTE.text,
] as const;
