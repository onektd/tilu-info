"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, type ReactNode } from "react";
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

let lastIndicatorRect: {
  left: number;
  width: number;
  tab: StudentNavTab;
} | null = null;

export function StudentShell({
  children,
  headerAction,
  activeTab,
}: StudentShellProps) {
  const pathname = usePathname();
  const resolvedTab = activeTab ?? getActiveStudentNavTab(pathname);
  const isCalendar = resolvedTab === "calendar";
  const isRuokavuorot = resolvedTab === "ruokavuorot";
  const isRuokalistat = resolvedTab === "ruokalistat";
  const isStaff = resolvedTab === "staff";

  const navRef = useRef<HTMLElement | null>(null);
  const indicatorRef = useRef<HTMLSpanElement | null>(null);

  useLayoutEffect(() => {
    const navEl = navRef.current;
    const indicatorEl = indicatorRef.current;
    if (!navEl || !indicatorEl) return;

    const activeEl =
      resolvedTab !== null
        ? navEl.querySelector<HTMLElement>('[aria-current="page"]')
        : null;

    if (resolvedTab === null || !activeEl) {
      delete navEl.dataset.indicatorReady;
      indicatorEl.style.opacity = "0";
      return;
    }

    indicatorEl.style.opacity = "";

    const left = activeEl.offsetLeft;
    const width = activeEl.offsetWidth;
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (
      lastIndicatorRect &&
      lastIndicatorRect.tab !== resolvedTab &&
      !prefersReducedMotion
    ) {
      indicatorEl.style.transition = "none";
      indicatorEl.style.transform = `translate3d(${lastIndicatorRect.left}px, 0, 0)`;
      indicatorEl.style.width = `${lastIndicatorRect.width}px`;
      navEl.dataset.indicatorReady = "true";
      void indicatorEl.offsetWidth;
      indicatorEl.style.transition = "";
      indicatorEl.style.transform = `translate3d(${left}px, 0, 0)`;
      indicatorEl.style.width = `${width}px`;
    } else {
      indicatorEl.style.transition = "none";
      indicatorEl.style.transform = `translate3d(${left}px, 0, 0)`;
      indicatorEl.style.width = `${width}px`;
      navEl.dataset.indicatorReady = "true";
      void indicatorEl.offsetWidth;
      indicatorEl.style.transition = "";
    }

    lastIndicatorRect = { left, width, tab: resolvedTab };

    let prevNavWidth: number | null = null;
    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver((entries) => {
            const entryWidth =
              entries[0]?.contentRect.width ?? navEl.offsetWidth;
            if (prevNavWidth === null) {
              prevNavWidth = entryWidth;
              return;
            }
            if (Math.abs(entryWidth - prevNavWidth) < 0.5) {
              return;
            }
            prevNavWidth = entryWidth;

            const currentActive =
              navEl.querySelector<HTMLElement>('[aria-current="page"]');
            if (!currentActive) return;

            const nextLeft = currentActive.offsetLeft;
            const nextWidth = currentActive.offsetWidth;
            indicatorEl.style.transition = "none";
            indicatorEl.style.transform = `translate3d(${nextLeft}px, 0, 0)`;
            indicatorEl.style.width = `${nextWidth}px`;
            void indicatorEl.offsetWidth;
            indicatorEl.style.transition = "";
            lastIndicatorRect = {
              left: nextLeft,
              width: nextWidth,
              tab: resolvedTab,
            };
          })
        : null;

    resizeObserver?.observe(navEl);
    return () => {
      resizeObserver?.disconnect();
    };
  }, [resolvedTab]);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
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

          <nav ref={navRef} className={styles.nav} aria-label="Päävalikko">
            <span
              ref={indicatorRef}
              className={styles.navIndicator}
              aria-hidden="true"
            />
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
              href="/ruokalistat"
              prefetch={false}
              className={`${styles.navTab} ${
                isRuokalistat ? styles.navTabActive : ""
              }`}
              aria-current={isRuokalistat ? "page" : undefined}
            >
              Ruokalistat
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
        </div>
      </header>

      <div className={styles.container}>
        <main className={styles.main}>{children}</main>

        <SiteFooter variant="student" />
      </div>
    </div>
  );
}
