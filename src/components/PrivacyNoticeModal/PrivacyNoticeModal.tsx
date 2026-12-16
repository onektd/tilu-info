"use client";

import { useState } from "react";
import Link from "next/link";
import { ModalDialog } from "@/components/ModalDialog/ModalDialog";
import styles from "./PrivacyNoticeModal.module.css";

export interface PrivacyNoticeModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultLang?: "fi" | "en";
}

export function PrivacyNoticeModal({
  isOpen,
  onClose,
  defaultLang = "fi",
}: PrivacyNoticeModalProps) {
  const [lang, setLang] = useState<"fi" | "en">(defaultLang);

  const isEn = lang === "en";

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      titleId="privacy-notice-title"
      title={
        isEn
          ? "Unofficial Service & Privacy Notice"
          : "Epävirallinen palvelu & tietosuojaseloste"
      }
      subtitle={
        isEn
          ? "Tilu Info — Independent utility (ktd.one)"
          : "Tilu Info — Riippumaton opiskelijaprojekti (ktd.one)"
      }
      closeLabel={isEn ? "Close" : "Sulje"}
      maxWidth="md"
    >
      <div className={styles.content}>
        <div
          className={styles.langTrack}
          role="group"
          aria-label={isEn ? "Notice language" : "Selosteen kieli"}
        >
          <button
            type="button"
            className={`${styles.langBtn} ${
              lang === "fi" ? styles.langBtnActive : ""
            }`}
            aria-pressed={lang === "fi"}
            onClick={() => setLang("fi")}
          >
            Suomi
          </button>
          <button
            type="button"
            className={`${styles.langBtn} ${
              lang === "en" ? styles.langBtnActive : ""
            }`}
            aria-pressed={lang === "en"}
            onClick={() => setLang("en")}
          >
            English
          </button>
        </div>

        {isEn ? (
          <div className={styles.sections}>
            <section className={styles.section}>
              <h3 className={styles.heading}>1. Unofficial Status</h3>
              <p className={styles.text}>
                Tilu Info is an independent, non-commercial utility project
                maintained by an individual developer (ktd.one). It is{" "}
                <strong>not</strong> an official service, publication, or
                endorsed system of Tikkurilan lukio, the City of Vantaa, Vantti
                Oy, or Wilma. Official schedules are always in{" "}
                <strong>Wilma</strong>.
              </p>
            </section>

            <section className={styles.section}>
              <h3 className={styles.heading}>
                2. Staff Directory &amp; GDPR Notice
              </h3>
              <ul className={styles.list}>
                <li>
                  <strong>Data displayed (minimization):</strong> Only public
                  work contact fields (name, job title, work email, work phone).
                  No photos, personal addresses, or inferred metadata are
                  collected.
                </li>
                <li>
                  <strong>Public source:</strong> Fetched automatically from{" "}
                  <code>tikkurilanlukio.vantaa.fi</code>. The City of Vantaa
                  remains the original data controller.
                </li>
                <li>
                  <strong>Lawful basis:</strong> Legitimate interest (GDPR Art.
                  6(1)(f)) to provide a fast, internal school utility surfacing
                  already-public office contact details.
                </li>
                <li>
                  <strong>Freshness &amp; caching:</strong> Refreshes hourly on
                  the server (15 min CDN). Fallback and browser caches expire
                  within 24 hours. Search-engine indexing is blocked via{" "}
                  <code>robots.txt</code> and <code>noindex</code> headers.
                </li>
                <li>
                  <strong>Opt-out / removal (GDPR Art. 21):</strong> Staff
                  members can request immediate removal or correction by
                  emailing{" "}
                  <a href="mailto:hello@ktd.one" className={styles.inlineLink}>
                    hello@ktd.one
                  </a>
                  .
                </li>
              </ul>
            </section>

            <section className={styles.section}>
              <h3 className={styles.heading}>
                3. Schedule, Lunch &amp; Functional Storage
              </h3>
              <p className={styles.text}>
                Calendar events, lunch-shift PDFs, and lunch menus are fetched
                from Tikkurilan lukio&apos;s public Google Calendar feed, Google
                Drive attachments, and Vantti Oy&apos;s public CGI Aromi
                service. No tracking or analytics cookies are used;{" "}
                <code>localStorage</code> is used solely for functional caching.
              </p>
            </section>
          </div>
        ) : (
          <div className={styles.sections}>
            <section className={styles.section}>
              <h3 className={styles.heading}>1. Epävirallinen palvelu</h3>
              <p className={styles.text}>
                Tilu Info on yksityishenkilön (ktd.one) ylläpitämä
                ei-kaupallinen harraste- ja hyötyprojekti. Se{" "}
                <strong>ei ole</strong> Tikkurilan lukion, Vantaan kaupungin,
                Vantti Oy:n eikä Wilman virallinen palvelu tai viestintäkanava.
                Viralliset aikataulut löytyvät aina <strong>Wilmasta</strong>.
              </p>
            </section>

            <section className={styles.section}>
              <h3 className={styles.heading}>
                2. Henkilöstötiedot &amp; tietosuojaseloste (GDPR)
              </h3>
              <ul className={styles.list}>
                <li>
                  <strong>Käsiteltävät tiedot (minimointi):</strong> Vain
                  julkiset työyhteystiedot (nimi, tehtävänimike, työsähköposti
                  ja työpuhelin). Valokuvia tai yksityiselämän tietoja ei
                  kerätä.
                </li>
                <li>
                  <strong>Julkinen lähde:</strong> Tiedot noudetaan
                  automaattisesti sivulta{" "}
                  <code>tikkurilanlukio.vantaa.fi</code>. Alkuperäinen
                  rekisterinpitäjä on Vantaan kaupunki.
                </li>
                <li>
                  <strong>Oikeusperuste:</strong> Oikeutettu etu (GDPR 6 art. 1
                  kohdan f alakohta) koulun arkea helpottavana sisäisenä
                  hakemistona valmiiksi julkisista työyhteystiedoista.
                </li>
                <li>
                  <strong>Päivitystiheys &amp; säilytys:</strong> Palvelin
                  päivittää tiedot tunnin välein (CDN 15 min), ja vara- sekä
                  selainvälimuistit vanhenevat viimeistään 24 tunnissa.
                  Hakukoneindeksointi on estetty (<code>noindex</code> ja{" "}
                  <code>robots.txt</code>).
                </li>
                <li>
                  <strong>Poisto- ja vastustamisoikeus (GDPR 21 art.):</strong>{" "}
                  Henkilökunnan jäsen voi pyytää tietojensa välitöntä poistoa tai
                  oikaisua osoitteesta{" "}
                  <a href="mailto:hello@ktd.one" className={styles.inlineLink}>
                    hello@ktd.one
                  </a>
                  .
                </li>
              </ul>
            </section>

            <section className={styles.section}>
              <h3 className={styles.heading}>
                3. Kalenteri, ruokalista &amp; paikallinen välimuisti
              </h3>
              <p className={styles.text}>
                Kalenteri-, ruokavuoro- ja ruokalistatiedot haetaan julkisesta
                Google-kalenterisyötteestä, Google Drive -liitteistä sekä Vantti
                Oy:n julkisesta CGI Aromi -palvelusta. Sivusto ei käytä
                seurantaevästeitä; <code>localStorage</code> palvelee vain
                teknistä välimuistia (SVPL 917/2014 205 §).
              </p>
            </section>
          </div>
        )}

        <div className={styles.footerRow}>
          <Link
            href="/ehdot"
            className={styles.fullTermsLink}
            onClick={onClose}
          >
            {isEn
              ? "Open full terms & cookie notice (/ehdot)"
              : "Avaa täydelliset ehdot ja tietolähteet (/ehdot)"}
          </Link>
        </div>
      </div>
    </ModalDialog>
  );
}
