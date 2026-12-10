import React from "react";
import { OFFICIAL_WOLF_LOGO_WEBP } from "@/shared/constants/academy.constants";

export interface WolfWatermarkProps {
  /** Visual placement inside a `relative overflow-hidden` container */
  position?: "right" | "center" | "left" | "bottom-right";
  /** Responsive size preset */
  size?: "hero" | "section" | "compact" | "footer";
  /** Optional extra className */
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<WolfWatermarkProps["size"]>, string> = {
  hero: "w-[260px] sm:w-[360px] lg:w-[460px]",
  section: "w-[220px] sm:w-[300px] lg:w-[380px]",
  compact: "w-[160px] sm:w-[220px] lg:w-[260px]",
  footer: "w-[180px] sm:w-[240px]",
};

const POSITION_CLASSES: Record<NonNullable<WolfWatermarkProps["position"]>, string> = {
  right: "right-[-4%] sm:right-[2%] top-1/2 -translate-y-1/2",
  center: "left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2",
  left: "left-[-4%] sm:left-[2%] top-1/2 -translate-y-1/2",
  "bottom-right": "right-4 bottom-2",
};

/**
 * Decorative, low-opacity watermark using the official NISQ Vanguard wolf-and-shield emblem.
 * Preserves original aspect ratio (`object-contain`), never blocks pointer events,
 * and stays cleanly separated from foreground interactive UI.
 */
export function WolfWatermark({
  position = "right",
  size = "section",
  className = "",
}: WolfWatermarkProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute z-0 overflow-hidden ${POSITION_CLASSES[position]} ${className}`}
    >
      <img
        src={OFFICIAL_WOLF_LOGO_WEBP}
        alt=""
        loading="lazy"
        decoding="async"
        className={`${SIZE_CLASSES[size]} h-auto aspect-square object-contain opacity-[0.045] dark:opacity-[0.06] grayscale-[15%]`}
      />
    </div>
  );
}
