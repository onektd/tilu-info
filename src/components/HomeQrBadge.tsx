"use client";

import { useMemo } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import styles from "./HomeQrBadge.module.css";

const QR_QUIET_ZONE = 2;
const TARGET_URL = "https://tilu.ktd.one";

/**
 * Renders a squircle QR code badge pointing to `https://tilu.ktd.one`.
 */
export function HomeQrBadge() {
  const qrSvg = useMemo(() => {
    const qr = QRCode.create(TARGET_URL, { errorCorrectionLevel: "M" });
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
  }, []);

  return (
    <Link
      href="/"
      className={styles.qrCard}
      aria-label={`Avaa etusivu puhelimessa / Open homepage on phone (${TARGET_URL})`}
      title={TARGET_URL}
    >
      <span className={styles.qrInner}>
        <svg
          className={styles.qrSvg}
          viewBox={`${-QR_QUIET_ZONE} ${-QR_QUIET_ZONE} ${
            qrSvg.size + QR_QUIET_ZONE * 2
          } ${qrSvg.size + QR_QUIET_ZONE * 2}`}
          shapeRendering="crispEdges"
          focusable="false"
          aria-hidden="true"
        >
          <path d={qrSvg.path} fill="currentColor" />
        </svg>
      </span>
    </Link>
  );
}
