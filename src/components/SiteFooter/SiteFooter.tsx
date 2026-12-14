import Link from "next/link";
import { KtdLogo } from "@/components/KtdLogo/KtdLogo";
import styles from "./SiteFooter.module.css";

export interface SiteFooterProps {
  variant?: "student" | "launcher";
}

function MonitorIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={styles.kioskIcon}
    >
      <rect x="2" y="2.5" width="12" height="8.5" rx="1.5" />
      <path d="M5.5 13.5h5" />
      <path d="M8 11v2.5" />
    </svg>
  );
}

export function SiteFooter({ variant = "student" }: SiteFooterProps) {
  return (
    <footer className={styles.footer}>
      <div className={styles.left}>
        <a
          href="https://ktd.one"
          target="_blank"
          rel="noopener noreferrer"
          className={styles.brandLink}
          aria-label="ktd.one"
        >
          <KtdLogo size="md" />
        </a>

        <div className={styles.meta}>
          <p className={styles.summary}>
            Tiedot perustuvat julkisiin lähteisiin. Emme vastaa mahdollisista
            virheistä.
          </p>
          <span className={styles.middleDot} aria-hidden="true">
            ·
          </span>
          <Link href="/ehdot" className={styles.noticeLink}>
            Evästeet, tietosuoja &amp; ehdot
          </Link>
        </div>
      </div>

      <div className={styles.right}>
        <div className={styles.contactRow}>
          <a href="mailto:hello@ktd.one" className={styles.contactLink}>
            hello@ktd.one
          </a>
        </div>

        {variant !== "launcher" ? (
          <Link href="/kiosk" prefetch={false} className={styles.kioskLink}>
            <MonitorIcon />
            <span>Kiosk-näkymä</span>
            <span className={styles.kioskArrow} aria-hidden="true">
              →
            </span>
          </Link>
        ) : null}
      </div>
    </footer>
  );
}
