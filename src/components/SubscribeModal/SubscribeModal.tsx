"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import styles from "./SubscribeModal.module.css";

const MOBILE_BREAKPOINT = 640;
const POPOVER_GAP = 8;
const VIEWPORT_MARGIN = 12;

interface SubscribeModalProps {
  icsUrl: string;
  isOpen: boolean;
  anchorEl?: HTMLElement | null;
  onClose: () => void;
}

export function SubscribeModal({
  icsUrl,
  isOpen,
  anchorEl = null,
  onClose,
}: SubscribeModalProps) {
  const [copied, setCopied] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const pointerDownInsideRef = useRef(false);
  const lastAnchorRef = useRef<HTMLElement | null>(null);

  const webcalUrl = icsUrl.replace(/^https?:\/\//i, "webcal://");
  const googleCalendarUrl = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(
    webcalUrl
  )}`;

  const restoreAnchorFocus = useCallback(() => {
    const target = lastAnchorRef.current;
    if (target && target.isConnected) {
      target.focus({ preventScroll: true });
    }
  }, []);

  const handleCloseWithFocusRestore = useCallback(() => {
    onClose();
    requestAnimationFrame(restoreAnchorFocus);
  }, [onClose, restoreAnchorFocus]);

  const updatePosition = useCallback(() => {
    const el = popoverRef.current;
    if (!el || typeof window === "undefined") return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    if (vw < MOBILE_BREAKPOINT) {
      el.style.left = "";
      el.style.top = "";
      return;
    }

    const pw = el.offsetWidth;
    const ph = el.offsetHeight;

    if (!anchorEl || !anchorEl.isConnected) {
      el.style.left = `${Math.max(VIEWPORT_MARGIN, Math.round((vw - pw) / 2))}px`;
      el.style.top = `${Math.max(VIEWPORT_MARGIN, Math.round((vh - ph) / 2))}px`;
      return;
    }

    const rect = anchorEl.getBoundingClientRect();
    const nextLeft = Math.max(
      VIEWPORT_MARGIN,
      Math.min(rect.right - pw, vw - VIEWPORT_MARGIN - pw)
    );
    const fitsBelow = rect.bottom + POPOVER_GAP + ph <= vh - VIEWPORT_MARGIN;
    const nextTop = fitsBelow
      ? rect.bottom + POPOVER_GAP
      : Math.max(VIEWPORT_MARGIN, rect.top - POPOVER_GAP - ph);

    el.style.left = `${Math.round(nextLeft)}px`;
    el.style.top = `${Math.round(nextTop)}px`;
  }, [anchorEl]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    if (anchorEl) {
      lastAnchorRef.current = anchorEl;
    }
    updatePosition();
  }, [isOpen, anchorEl, updatePosition]);

  useEffect(() => {
    if (!isOpen) return;

    closeBtnRef.current?.focus({ preventScroll: true });

    let rafId = 0;
    const scheduleReposition = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updatePosition);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        handleCloseWithFocusRestore();
        return;
      }

      if (event.key === "Tab" && popoverRef.current) {
        const focusables = Array.from(
          popoverRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;

        if (event.shiftKey) {
          if (active === first || !popoverRef.current.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !popoverRef.current.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      pointerDownInsideRef.current = Boolean(
        target && popoverRef.current?.contains(target)
      );
    };

    const handleDocumentClick = (e: MouseEvent) => {
      if (pointerDownInsideRef.current) {
        pointerDownInsideRef.current = false;
        return;
      }

      const target = e.target as Element | null;
      if (!target) return;
      if (popoverRef.current?.contains(target)) return;
      if (target.closest('[data-subscribe-popover-trigger="true"]')) return;

      onClose();
    };

    window.addEventListener("resize", scheduleReposition);
    window.addEventListener("scroll", scheduleReposition, true);
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("click", handleDocumentClick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", scheduleReposition);
      window.removeEventListener("scroll", scheduleReposition, true);
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("click", handleDocumentClick);
    };
  }, [isOpen, onClose, updatePosition, handleCloseWithFocusRestore]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(icsUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  if (!isOpen || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <>
      <div
        className={styles.mobileScrim}
        aria-hidden="true"
        onClick={handleCloseWithFocusRestore}
      />
      <div
        ref={popoverRef}
        role="dialog"
        aria-modal="false"
        aria-labelledby="subscribe-modal-title"
        className={styles.popover}
      >
        <div className={styles.header}>
          <h2 id="subscribe-modal-title" className={styles.title}>
            Tilaa kalenteri
          </h2>

          <button
            ref={closeBtnRef}
            type="button"
            className={styles.closeBtn}
            onClick={handleCloseWithFocusRestore}
            aria-label="Sulje"
          >
            ✕
          </button>
        </div>

        <div className={styles.body}>
          <div className={styles.linkList}>
            <a href={webcalUrl} className={styles.linkRow}>
              <span className={styles.linkLeading}>
                <svg
                  className={styles.rowIcon}
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="2" y="3" width="12" height="11" rx="2" />
                  <path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" />
                </svg>
                <span className={styles.rowLabel}>Apple Kalenteri / Outlook</span>
              </span>
              <svg
                className={styles.externalIcon}
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6.5 3.5H3.5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-3" />
                <path d="M9.5 2.5h4v4M13.5 2.5L7.5 8.5" />
              </svg>
            </a>

            <a
              href={googleCalendarUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.linkRow}
            >
              <span className={styles.linkLeading}>
                <svg
                  className={styles.rowIcon}
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="8" cy="8" r="5.75" />
                  <path d="M8 5.25v5.5M5.25 8h5.5" />
                </svg>
                <span className={styles.rowLabel}>Google Kalenteri</span>
              </span>
              <svg
                className={styles.externalIcon}
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6.5 3.5H3.5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-3" />
                <path d="M9.5 2.5h4v4M13.5 2.5L7.5 8.5" />
              </svg>
            </a>
          </div>

          <div className={styles.copySection}>
            <label htmlFor="subscribe-ics-url" className={styles.copyLabel}>
              ICS-tilausosoite
            </label>
            <div className={styles.copyGroup}>
              <input
                id="subscribe-ics-url"
                type="text"
                readOnly
                value={icsUrl}
                onFocus={(e) => e.currentTarget.select()}
                className={styles.urlInput}
              />
              <button
                type="button"
                onClick={handleCopy}
                className={`${styles.copyBtn} ${
                  copied ? styles.copyBtnDone : ""
                }`}
              >
                {copied ? "Kopioitu" : "Kopioi"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>,
    document.body
  );
}
