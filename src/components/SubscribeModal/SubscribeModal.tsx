"use client";

import { useState } from "react";
import { ModalDialog } from "@/components/ModalDialog/ModalDialog";
import styles from "./SubscribeModal.module.css";

interface SubscribeModalProps {
  icsUrl: string;
  isOpen: boolean;
  onClose: () => void;
}

export function SubscribeModal({ icsUrl, isOpen, onClose }: SubscribeModalProps) {
  const [copied, setCopied] = useState(false);

  const webcalUrl = icsUrl.replace(/^https?:\/\//i, "webcal://");
  const googleCalendarUrl = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(
    webcalUrl
  )}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(icsUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title="Tilaa Tilu-kalenteri"
      titleId="subscribe-modal-title"
      subtitle="Lisää lukuvuoden tapahtumat omaan kalenteriisi."
      maxWidth="sm"
    >
      <div className={styles.actions}>
        <a href={webcalUrl} className={styles.optionBtn}>
          <span className={styles.optionIcon} aria-hidden="true">
            <svg viewBox="0 0 20 20" width="18" height="18" fill="none">
              <rect
                x="3"
                y="4"
                width="14"
                height="13"
                rx="2.5"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <path
                d="M3 8.5h14M7 2.5v3M13 2.5v3"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className={styles.optionText}>
            <span className={styles.optionTitle}>Apple Kalenteri / Outlook</span>
            <span className={styles.optionDesc}>
              Avaa laitteen kalenterisovelluksessa
            </span>
          </span>
        </a>

        <a
          href={googleCalendarUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.optionBtn}
        >
          <span className={styles.optionIcon} aria-hidden="true">
            <svg viewBox="0 0 20 20" width="18" height="18" fill="none">
              <circle
                cx="10"
                cy="10"
                r="7"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <path
                d="M10 6.5v7M6.5 10h7"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className={styles.optionText}>
            <span className={styles.optionTitle}>Google Kalenteri</span>
            <span className={styles.optionDesc}>
              Lisää Google-tilillesi selaimessa
            </span>
          </span>
        </a>

        <button
          type="button"
          onClick={handleCopy}
          className={`${styles.optionBtn} ${copied ? styles.optionCopied : ""}`}
        >
          <span className={styles.optionIcon} aria-hidden="true">
            <svg viewBox="0 0 20 20" width="18" height="18" fill="none">
              <rect
                x="7"
                y="7"
                width="9.5"
                height="9.5"
                rx="2"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <path
                d="M13 7V5.2A1.7 1.7 0 0 0 11.3 3.5H5.2A1.7 1.7 0 0 0 3.5 5.2v6.1A1.7 1.7 0 0 0 5.2 13H7"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className={styles.optionText}>
            <span className={styles.optionTitle}>
              {copied ? "Kopioitu leikepöydälle!" : "Kopioi ICS-linkki"}
            </span>
            <span className={styles.optionDesc}>
              Liitä osoite manuaalisesti kalenterisovellukseen
            </span>
          </span>
        </button>
      </div>
    </ModalDialog>
  );
}
