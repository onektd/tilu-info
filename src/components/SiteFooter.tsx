"use client";

import { useState } from "react";
import Link from "next/link";
import { KtdLogo } from "./KtdLogo";
import { ModalDialog } from "./ModalDialog";
import styles from "./SiteFooter.module.css";

export interface SiteFooterProps {
  variant?: "student" | "launcher";
}

function LegalNoticeModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title="Tietosuoja, evästeet ja ehdot"
      subtitle="Privacy, Cookies & Terms"
      titleId="site-legal-notice-title"
      maxWidth="md"
    >
      <div className={styles.noticeSections}>
        <section className={styles.noticeCard}>
          <h3 className={styles.noticeHeading}>
            Evästeet ja paikallinen tallennus
            <span className={styles.noticeHeadingEn} lang="en">
              Cookies &amp; Local Storage
            </span>
          </h3>
          <p className={styles.noticeText}>
            Sivusto ei käytä seuranta-, analytiikka- tai mainosevästeitä.
            Selaimesi paikallista tallennustilaa (<code>localStorage</code>)
            käytetään ainoastaan lukujärjestyksen, ruokavuorojen ja
            yhteystietojen tallentamiseen laitteellesi latausnopeuden
            parantamiseksi.
          </p>
          <p className={styles.noticeTextEn} lang="en">
            This site uses no tracking, analytics, or advertising cookies. Only
            essential browser storage (<code>localStorage</code>) is used on your
            device to cache schedules, lunch shifts, and directory info for
            faster loading.
          </p>
        </section>

        <section className={styles.noticeCard}>
          <h3 className={styles.noticeHeading}>
            Käyttöehdot ja vastuuvapaus
            <span className={styles.noticeHeadingEn} lang="en">
              Terms &amp; Disclaimer
            </span>
          </h3>
          <p className={styles.noticeText}>
            Tilu Info on Tikkurilan lukion infonäyttö- ja opiskelijapalvelu,
            jonka tiedot haetaan automaattisesti koulun julkisesta kalenterista
            ja verkkosivuilta. Aikataulut ja ruokavuorot voivat muuttua lyhyellä
            varoitusajalla — viralliset Wilma- ja koulutiedotteet ovat aina
            ensisijaisia.
          </p>
          <p className={styles.noticeTextEn} lang="en">
            Tilu Info is an informational display and student utility for
            Tikkurilan lukio whose data is fetched automatically from the school
            calendar and website. Schedules and lunch shifts may change on short
            notice — official Wilma and school announcements always take
            precedence.
          </p>
        </section>

        <section className={styles.noticeCard}>
          <h3 className={styles.noticeHeading}>
            Tietosuoja
            <span className={styles.noticeHeadingEn} lang="en">
              Privacy
            </span>
          </h3>
          <p className={styles.noticeText}>
            Koulun kalenteri- ja henkilöstötietojen rekisterinpitäjänä toimii
            Vantaan kaupunki. Sovellus ei kerää käyttäjistä henkilötietoja eikä
            käytä kolmannen osapuolen seurantaohjelmistoja.
          </p>
          <p className={styles.noticeTextEn} lang="en">
            The City of Vantaa (Vantaan kaupunki) is the data controller for
            school calendar and staff directory information. This app collects
            no personal user data and uses no third-party tracking scripts.
          </p>
        </section>
      </div>
    </ModalDialog>
  );
}

export function SiteFooter({ variant = "student" }: SiteFooterProps) {
  const [isNoticeOpen, setIsNoticeOpen] = useState(false);

  if (variant === "launcher") {
    return (
      <>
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
              Ei seurantaevästeitä · Viralliset tiedot Wilmasta
            </p>
            <button
              type="button"
              className={styles.noticeBtn}
              onClick={() => setIsNoticeOpen(true)}
            >
              Evästeet, tietosuoja &amp; ehdot / Privacy &amp; Terms
            </button>
          </div>
        </footer>

        <LegalNoticeModal
          isOpen={isNoticeOpen}
          onClose={() => setIsNoticeOpen(false)}
        />
      </>
    );
  }

  return (
    <>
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
          <div className={styles.footerLegalRow}>
            <p className={styles.footerSummary}>
              Ei seurantaevästeitä · Viralliset tiedot Wilmasta
            </p>
            <button
              type="button"
              className={styles.noticeBtn}
              onClick={() => setIsNoticeOpen(true)}
            >
              Evästeet, tietosuoja &amp; ehdot
            </button>
          </div>

          <Link href="/kiosk" prefetch={false} className={styles.kioskLink}>
            Kiosk-näkymä
          </Link>
        </div>
      </footer>

      <LegalNoticeModal
        isOpen={isNoticeOpen}
        onClose={() => setIsNoticeOpen(false)}
      />
    </>
  );
}
