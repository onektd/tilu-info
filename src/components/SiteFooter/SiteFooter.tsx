import Link from "next/link";
import { KtdLogo } from "@/components/KtdLogo/KtdLogo";
import styles from "./SiteFooter.module.css";

export interface SiteFooterProps {
  variant?: "student" | "launcher";
}

export function SiteFooter({ variant = "student" }: SiteFooterProps) {
  if (variant === "launcher") {
    return (
      <footer className={`${styles.footer} ${styles.footerLauncher}`}>
        <div className={styles.footerTop}>
          <a
            href="https://ktd.one"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.footerBrandLink}
            aria-label="ktd.one"
          >
            <KtdLogo size="md" />
          </a>

          <div className={styles.footerContacts}>
            <span className={styles.footerContactLabel}>
              In case of issues, contact:
            </span>
            <a href="mailto:hello@ktd.one" className={styles.footerLink}>
              hello@ktd.one
            </a>
          </div>
        </div>

        <div className={styles.footerBottom}>
          <p className={styles.footerSummary}>
            Julkiset tiedot, virheet mahdollisia · Viralliset tiedot Wilmasta
          </p>
          <Link href="/ehdot" className={styles.noticeLink}>
            Evästeet, tietosuoja &amp; ehdot / Privacy &amp; Terms
          </Link>
        </div>
      </footer>
    );
  }

  return (
    <footer className={styles.footer}>
      <div className={styles.footerTop}>
        <a
          href="https://ktd.one"
          target="_blank"
          rel="noopener noreferrer"
          className={styles.footerBrandLink}
          aria-label="ktd.one"
        >
          <KtdLogo size="md" />
        </a>

        <div className={styles.footerContacts}>
          <a
            href="mailto:tikkurilanlukio@vantaa.fi"
            className={styles.footerLink}
          >
            tikkurilanlukio@vantaa.fi
          </a>
        </div>
      </div>

      <div className={styles.footerBottom}>
        <div className={styles.footerLegalRow}>
          <p className={styles.footerSummary}>
            Julkiset tiedot, virheet mahdollisia
          </p>
          <Link href="/ehdot" className={styles.noticeLink}>
            Evästeet, tietosuoja &amp; ehdot
          </Link>
        </div>

        <Link href="/kiosk" prefetch={false} className={styles.kioskLink}>
          Kiosk-näkymä
        </Link>
      </div>
    </footer>
  );
}
