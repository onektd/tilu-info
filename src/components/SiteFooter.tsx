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
      title="Evästeet, tietosuoja &amp; ehdot"
      subtitle="Cookies, Privacy & Terms"
      titleId="site-legal-notice-title"
      maxWidth="md"
    >
      <div className={styles.noticeSections}>
        <section className={styles.noticeCard}>
          <h3 className={styles.noticeHeading}>
            Tietolähteet ja sisällön oikeellisuus (Ehdot)
            <span className={styles.noticeHeadingEn} lang="en">
              Data Sources &amp; Terms
            </span>
          </h3>
          <p className={styles.noticeText}>
            Tilu Info kokoaa Tikkurilan lukion tapahtumat, periodit,
            ruokavuorot ja kanslian sekä henkilökunnan tiedot automaattisesti
            julkisista lähteistä (koulun julkinen Google-kalenterisyöte,
            Google Drive -liitteet ja{" "}
            <code>tikkurilanlukio.vantaa.fi</code>-yhteystietosivu). Tiedot
            tarjotaan sellaisenaan ilman takuuta niiden virheettömyydestä tai
            ajantasaisuudesta: välimuistit, jäsentely tai lähdetietojen
            muutokset voivat aiheuttaa viiveitä tai virheitä. Tarkista
            kriittiset ja viralliset tiedot aina suoraan virallisista
            kanavista, kuten Wilmasta.
          </p>
          <p className={styles.noticeTextEn} lang="en">
            Tilu Info gathers Tikkurilan lukio&apos;s events, periods, lunch
            shifts, and office/staff details from public sources (the
            school&apos;s public Google Calendar feed, Google Drive
            attachments, and <code>tikkurilanlukio.vantaa.fi</code>).
            Information is provided as-is without warranty and may contain
            errors or caching delays — always verify official details in
            Wilma.
          </p>
        </section>

        <section className={styles.noticeCard}>
          <h3 className={styles.noticeHeading}>
            Evästeet ja paikallinen tallennus
            <span className={styles.noticeHeadingEn} lang="en">
              Cookies &amp; Local Storage
            </span>
          </h3>
          <p className={styles.noticeText}>
            Sivusto ei aseta seuranta-, analytiikka- tai mainosevästeitä eikä
            käytä <code>sessionStorage</code>-tallennusta. Selaimesi
            paikallista tallennustilaa (<code>localStorage</code>) käytetään
            ainoastaan toiminnalliseen välimuistiin (kalenteri-, kanslia- ja
            ruokavuorotiedot enintään 7 vuorokaudeksi), jotta sivut latautuvat
            nopeammin eikä samoja tietoja tarvitse hakea jokaisella
            latauksella uudelleen.
          </p>
          <p className={styles.noticeTextEn} lang="en">
            This site sets no tracking, analytics, or advertising cookies and
            does not use <code>sessionStorage</code>. Only{" "}
            <code>localStorage</code> is used for strictly functional caching
            (up to 7 days for calendar, office, and lunch shift data) to speed
            up page loads.
          </p>
        </section>

        <section className={styles.noticeCard}>
          <h3 className={styles.noticeHeading}>
            Tekniset lokitiedot ja palveluntarjoajat (Tietosuoja)
            <span className={styles.noticeHeadingEn} lang="en">
              Technical Logs &amp; Service Providers (Privacy)
            </span>
          </h3>
          <p className={styles.noticeText}>
            Vaikka seurantaevästeitä ei ole, tavalliset verkkopyynnöt välittävät
            automaattisesti teknisiä yhteys- ja selaintietoja — kuten
            IP-osoitteen, laitteen ja käyttöjärjestelmän (esim.
            iPhone/iOS-version) <code>User-Agent</code>-tunnisteen, pyydetyn
            polun ja aikaleiman — <code>ktd.one</code>-palvelin- ja
            sovelluslokeihin sekä infrastruktuurin ja taustapalveluiden
            tarjoajille: <strong>Cloudflare</strong> (DNS, CDN ja
            tietoturva), <strong>Vercel</strong> (isännöinti,
            palvelinsuoritus ja pyyntölokit) sekä <strong>Google</strong>{" "}
            (julkinen Google-kalenterisyöte ja Google Drive -liitteet;
            käytettävä Poppins-fontti pakataan käännösvaiheessa eikä sitä
            ladata Googlen palvelimilta käytön aikana). Koulun kalenteri- ja
            henkilöstötietojen rekisterinpitäjänä toimii Vantaan kaupunki.
          </p>
          <p className={styles.noticeTextEn} lang="en">
            Even without tracking cookies, normal HTTP requests expose basic
            technical metadata (IP address, device/OS version via{" "}
            <code>User-Agent</code>, requested path, and timestamps) to{" "}
            <code>ktd.one</code> logs as well as <strong>Cloudflare</strong>{" "}
            (DNS/CDN/security), <strong>Vercel</strong> (hosting and request
            logs), and <strong>Google</strong> (public calendar feed and Drive
            attachments; fonts are self-hosted at build time). The City of
            Vantaa is the data controller for school calendar and staff data.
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
              Julkiset tiedot, virheet mahdollisia · Viralliset tiedot Wilmasta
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
