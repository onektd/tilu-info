"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import styles from "./HomeQrBadge.module.css";

function subscribeNoop() {
  return () => {};
}

function getOriginSnapshot(): string {
  return typeof window !== "undefined" ? window.location.origin : "";
}

function getOriginServerSnapshot(): string {
  return "";
}

/**
 * Renders a squircle QR code badge pointing to the site homepage (`/`),
 * automatically using the active browser origin (`window.location.origin`).
 */
export function HomeQrBadge() {
  const origin = useSyncExternalStore(
    subscribeNoop,
    getOriginSnapshot,
    getOriginServerSnapshot
  );

  const targetUrl = origin ? `${origin}/` : "";

  const qrSvg = useMemo(() => {
    if (!targetUrl) return null;
    const qr = QRCode.create(targetUrl, { errorCorrectionLevel: "M" });
    const size = qr.modules.size;
    let path = "";
    for (let row = 0; row < size; row += 1) {
      for (let col = 0; col < size; col += 1) {
        if (qr.modules.get(row, col)) {
          path += `M${col} ${row}h1v1h-1z`;
        }
      }
    }
    return { size, path };
  }, [targetUrl]);

  return (
    <Link
      href="/"
      className={styles.qrCard}
      aria-label={
        targetUrl
          ? `Avaa etusivu puhelimessa / Open homepage on phone (${targetUrl})`
          : "Avaa etusivu / Open homepage"
      }
      title={targetUrl || undefined}
    >
      {qrSvg ? (
        <svg
          className={styles.qrSvg}
          viewBox={`0 0 ${qrSvg.size} ${qrSvg.size}`}
          shapeRendering="crispEdges"
          focusable="false"
          aria-hidden="true"
        >
          <path d={qrSvg.path} fill="currentColor" />
        </svg>
      ) : (
        <span className={styles.qrPlaceholder} aria-hidden="true" />
      )}
    </Link>
  );
}
