"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./SubscribeModal.module.css";

interface SubscribeModalProps {
  icsUrl: string;
  isOpen: boolean;
  onClose: () => void;
}

export function SubscribeModal({ icsUrl, isOpen, onClose }: SubscribeModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === "undefined") return null;

  const webcalUrl = icsUrl.replace(/^https?:\/\//i, "webcal://");
  const googleCalendarUrl = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcalUrl)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(icsUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return createPortal(
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="subscribe-modal-title"
      onClick={onClose}
    >
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div>
            <h2 id="subscribe-modal-title" className={styles.title}>
              Tilaa Tilu-kalenteri
            </h2>
            <p className={styles.subtitle}>
              Lisää lukuvuoden tapahtumat omaan kalenteriisi.
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Sulje"
          >
            ✕
          </button>
        </div>

        <div className={styles.actions}>
          <a href={webcalUrl} className={styles.optionBtn}>
            <span className={styles.optionTitle}>Apple Kalenteri / Outlook</span>
            <span className={styles.optionDesc}>Avaa laitteen kalenterisovelluksessa</span>
          </a>

          <a
            href={googleCalendarUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.optionBtn}
          >
            <span className={styles.optionTitle}>Google Kalenteri</span>
            <span className={styles.optionDesc}>Lisää Google-tilillesi selaimessa</span>
          </a>

          <button
            type="button"
            onClick={handleCopy}
            className={`${styles.optionBtn} ${copied ? styles.optionCopied : ""}`}
          >
            <span className={styles.optionTitle}>
              {copied ? "Kopioitu leikepöydälle!" : "Kopioi ICS-linkki"}
            </span>
            <span className={styles.optionDesc}>
              Liitä osoite manuaalisesti kalenterisovellukseen
            </span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
