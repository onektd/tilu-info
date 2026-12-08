"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { KtdLogo } from "./KtdLogo";
import { TiluLogo } from "./TiluLogo";
import styles from "./StudentShell.module.css";

interface StudentShellProps {
  children: ReactNode;
  headerAction?: ReactNode;
}

export function StudentShell({ children, headerAction }: StudentShellProps) {
  const pathname = usePathname();
  const isCalendar = pathname === "/";
  const isStaff = pathname === "/henkilokunta";

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <div className={styles.brandRow}>
            <Link href="/" className={styles.brandLink} aria-label="Tikkurilan lukio etusivu">
              <TiluLogo size="sm" />
            </Link>
            {headerAction ? (
              <div className={styles.headerAction}>{headerAction}</div>
            ) : null}
          </div>

          <nav className={styles.nav} aria-label="Päävalikko">
            <Link
              href="/"
              className={`${styles.navTab} ${isCalendar ? styles.navTabActive : ""}`}
              aria-current={isCalendar ? "page" : undefined}
            >
              Kalenteri
            </Link>
            <Link
              href="/henkilokunta"
              className={`${styles.navTab} ${isStaff ? styles.navTabActive : ""}`}
              aria-current={isStaff ? "page" : undefined}
            >
              Henkilökunta
            </Link>
          </nav>
        </header>

        <main className={styles.main}>{children}</main>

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
              <a href="mailto:hello@ktd.one" className={styles.footerLink}>
                hello@ktd.one
              </a>
              <span className={styles.footerDot} aria-hidden="true">
                ·
              </span>
              <a
                href="mailto:tikkurilanlukio@vantaa.fi"
                className={styles.footerLink}
              >
                tikkurilanlukio@vantaa.fi
              </a>
            </div>
          </div>

          <div className={styles.footerBottom}>
            <Link href="/kiosk" className={styles.kioskLink}>
              Kiosk-näkymä
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
