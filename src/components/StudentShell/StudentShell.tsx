"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  getActiveStudentNavTab,
  type StudentNavTab,
} from "@/components/calendar-ui";
import { SiteFooter } from "@/components/SiteFooter/SiteFooter";
import { TiluLogo } from "@/components/TiluLogo/TiluLogo";
import styles from "./StudentShell.module.css";

interface StudentShellProps {
  children: ReactNode;
  headerAction?: ReactNode;
  activeTab?: StudentNavTab;
}

export function StudentShell({
  children,
  headerAction,
  activeTab,
}: StudentShellProps) {
  const pathname = usePathname();
  const resolvedTab = activeTab ?? getActiveStudentNavTab(pathname);
  const isCalendar = resolvedTab === "calendar";
  const isRuokavuorot = resolvedTab === "ruokavuorot";
  const isStaff = resolvedTab === "staff";

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <div className={styles.brandRow}>
            <Link
              href="/"
              className={styles.brandLink}
              aria-label="Tikkurilan lukio etusivu"
            >
              <TiluLogo size="sm" />
            </Link>
            {headerAction ? (
              <div className={styles.headerAction}>{headerAction}</div>
            ) : null}
          </div>

          <nav className={styles.nav} aria-label="Päävalikko">
            <Link
              href="/"
              prefetch={false}
              className={`${styles.navTab} ${
                isCalendar ? styles.navTabActive : ""
              }`}
              aria-current={isCalendar ? "page" : undefined}
            >
              Kalenteri
            </Link>
            <Link
              href="/ruokavuorot"
              prefetch={false}
              className={`${styles.navTab} ${
                isRuokavuorot ? styles.navTabActive : ""
              }`}
              aria-current={isRuokavuorot ? "page" : undefined}
            >
              Ruokavuorot
            </Link>
            <Link
              href="/henkilokunta"
              prefetch={false}
              className={`${styles.navTab} ${isStaff ? styles.navTabActive : ""}`}
              aria-current={isStaff ? "page" : undefined}
            >
              Henkilökunta
            </Link>
          </nav>
        </header>

        <main className={styles.main}>{children}</main>

        <SiteFooter variant="student" />
      </div>
    </div>
  );
}
