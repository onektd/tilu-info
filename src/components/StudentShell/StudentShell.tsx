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

const NAV_ITEMS: Array<{
  tab: Exclude<StudentNavTab, null>;
  href: string;
  label: string;
}> = [
  { tab: "today", href: "/", label: "Tänään" },
  { tab: "calendar", href: "/kalenteri", label: "Kalenteri" },
  { tab: "ruokavuorot", href: "/ruokavuorot", label: "Ruokavuorot" },
  { tab: "ruokalistat", href: "/ruokalistat", label: "Ruokalistat" },
  { tab: "staff", href: "/henkilokunta", label: "Henkilökunta" },
];

const MOBILE_BOTTOM_ITEMS: Array<{
  tab: StudentNavTab;
  href: string;
  label: string;
  ariaLabel: string;
}> = [
  { tab: "today", href: "/", label: "Tänään", ariaLabel: "Tänään" },
  { tab: "calendar", href: "/kalenteri", label: "Kalenteri", ariaLabel: "Kalenteri" },
  { tab: "ruokavuorot", href: "/ruokavuorot", label: "Vuorot", ariaLabel: "Ruokavuorot" },
  { tab: "ruokalistat", href: "/ruokalistat", label: "Lounas", ariaLabel: "Ruokalistat" },
  { tab: "staff", href: "/henkilokunta", label: "Kanslia", ariaLabel: "Henkilökunta ja kanslia" },
];

function NavTabIcon({
  tab,
  className,
  size = 16,
}: {
  tab: StudentNavTab;
  className?: string;
  size?: number;
}) {
  const shared = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true as const,
  };

  switch (tab) {
    case "today":
      return (
        <svg {...shared}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
        </svg>
      );
    case "calendar":
      return (
        <svg {...shared}>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      );
    case "ruokavuorot":
      return (
        <svg {...shared}>
          <circle cx="12" cy="12" r="9" />
          <polyline points="12 7 12 12 15.5 14" />
        </svg>
      );
    case "ruokalistat":
      return (
        <svg {...shared}>
          <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
          <path d="M7 2v20" />
          <path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
        </svg>
      );
    case "staff":
      return (
        <svg {...shared}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
  }
}

export function StudentShell({
  children,
  headerAction,
  activeTab,
}: StudentShellProps) {
  const pathname = usePathname();
  const resolvedTab = activeTab ?? getActiveStudentNavTab(pathname);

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
            {NAV_ITEMS.map((item) => {
              const isActive = resolvedTab === item.tab;
              return (
                <Link
                  key={item.tab}
                  href={item.href}
                  prefetch={false}
                  className={`${styles.navTab} ${
                    isActive ? styles.navTabActive : ""
                  }`}
                  aria-current={isActive ? "page" : undefined}
                >
                  <NavTabIcon tab={item.tab} className={styles.navIcon} />
                  <span className={styles.navLabel}>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <div className={styles.container}>
        <main className={styles.main}>{children}</main>

        <SiteFooter variant="student" />
      </div>

      <nav className={styles.bottomNav} aria-label="Päänavigaatio">
        {MOBILE_BOTTOM_ITEMS.map((item) => {
          const isActive = resolvedTab === item.tab;
          return (
            <Link
              key={item.tab}
              href={item.href}
              prefetch={false}
              aria-label={item.ariaLabel}
              aria-current={isActive ? "page" : undefined}
              className={`${styles.bottomNavTab} ${
                isActive ? styles.bottomNavTabActive : ""
              }`}
            >
              <NavTabIcon
                tab={item.tab}
                size={20}
                className={styles.navIcon}
              />
              <span className={styles.bottomNavLabel}>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
