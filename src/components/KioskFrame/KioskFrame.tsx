"use client";

import { useLayoutEffect, type ReactNode } from "react";
import type { HelsinkiParts } from "@/lib/date-utils";
import { DisplayHeader } from "@/components/DisplayHeader/DisplayHeader";
import styles from "./KioskFrame.module.css";

export interface KioskFrameProps {
  /** Value from useKioskState().safeBorderPx (the ?border= query param). */
  safeBorderPx: number;
  title: ReactNode;
  subtitle?: ReactNode;
  periodLabel?: ReactNode;
  badgeText?: ReactNode;
  nowParts: HelsinkiParts;
  usedFallbackCache?: boolean;
  showHomeQr?: boolean;
  /** Absolutely positioned extras (e.g. progress bar). */
  overlay?: ReactNode;
  children: ReactNode;
}

/**
 * Shared shell for every kiosk page: owns ?border= overscan padding, outer
 * padding, header-to-content gap and the DisplayHeader. Children fill `.body`.
 */
export function KioskFrame({
  safeBorderPx,
  title,
  subtitle,
  periodLabel,
  badgeText,
  nowParts,
  usedFallbackCache = false,
  showHomeQr = true,
  overlay,
  children,
}: KioskFrameProps) {
  useLayoutEffect(() => {
    document.documentElement.style.setProperty(
      "--kiosk-safe-border",
      `${safeBorderPx}px`
    );
  }, [safeBorderPx]);

  return (
    <main className={`kiosk ${styles.viewport}`}>
      <DisplayHeader
        title={title}
        subtitle={subtitle}
        periodLabel={periodLabel}
        badgeText={badgeText}
        nowParts={nowParts}
        usedFallbackCache={usedFallbackCache}
        showHomeQr={showHomeQr}
      />
      <div className={styles.body}>{children}</div>
      {overlay}
    </main>
  );
}
