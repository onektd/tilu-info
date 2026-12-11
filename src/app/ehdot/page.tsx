import type { Metadata } from "next";
import Link from "next/link";
import { KtdLogo } from "@/components/KtdLogo/KtdLogo";
import { TiluLogo } from "@/components/TiluLogo/TiluLogo";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Evästeet, tietosuoja & ehdot — Tikkurilan lukio",
  description:
    "Tilu Info -palvelun tietolähteet, evästeet, paikallinen tallennus ja tietosuojaseloste (Cookies, Privacy & Terms).",
};

export default function EhdotPage() {
  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.topBar}>
          <div className={styles.brandGroup}>
            <Link
              href="/"
              className={styles.brandLink}
              aria-label="Tikkurilan lukio etusivu"
            >
              <TiluLogo size="sm" />
            </Link>
            <a
              href="https://ktd.one"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.ktdLogoLink}
              aria-label="ktd.one"
            >
              <KtdLogo size="md" />
            </a>
          </div>

          <Link href="/" className={styles.backLink}>
            ← Takaisin kalenteriin
          </Link>
        </header>

        <main className={styles.panel}>
          <header className={styles.header}>
            <h1 className={styles.title}>Evästeet, tietosuoja &amp; ehdot</h1>
            <p className={styles.subtitle} lang="en">
              Cookies, Privacy &amp; Terms
            </p>
          </header>

          <div className={styles.noticeSections}>
            <section className={styles.noticeCard}>
              <h2 className={styles.noticeHeading}>
                Tietolähteet ja sisällön oikeellisuus (Ehdot)
                <span className={styles.noticeHeadingEn} lang="en">
                  Data Sources &amp; Terms
                </span>
              </h2>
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
              <h2 className={styles.noticeHeading}>
                Evästeet ja paikallinen tallennus
                <span className={styles.noticeHeadingEn} lang="en">
                  Cookies &amp; Local Storage
                </span>
              </h2>
              <p className={styles.noticeText}>
                Sivusto ei aseta seuranta-, analytiikka- tai mainosevästeitä eikä
                käytä <code>sessionStorage</code>-tallennusta. Selaimesi
                paikallista tallennustilaa (<code>localStorage</code>) käytetään
                ainoastaan toiminnalliseen välimuistiin (kalenteri-, kanslia- ja
                ruokavuorotiedot enintään 7 vuorokaudeksi), jotta sivut
                latautuvat nopeammin eikä samoja tietoja tarvitse hakea
                jokaisella latauksella uudelleen.
              </p>
              <p className={styles.noticeTextEn} lang="en">
                This site sets no tracking, analytics, or advertising cookies
                and does not use <code>sessionStorage</code>. Only{" "}
                <code>localStorage</code> is used for strictly functional
                caching (up to 7 days for calendar, office, and lunch shift
                data) to speed up page loads.
              </p>
            </section>

            <section className={styles.noticeCard}>
              <h2 className={styles.noticeHeading}>
                Tekniset lokitiedot ja palveluntarjoajat (Tietosuoja)
                <span className={styles.noticeHeadingEn} lang="en">
                  Technical Logs &amp; Service Providers (Privacy)
                </span>
              </h2>
              <p className={styles.noticeText}>
                Vaikka seurantaevästeitä ei ole, tavalliset verkkopyynnöt
                välittävät automaattisesti teknisiä yhteys- ja selaintietoja —
                kuten IP-osoitteen, laitteen ja käyttöjärjestelmän (esim.
                iPhone/iOS-version) <code>User-Agent</code>-tunnisteen,
                pyydetyn polun ja aikaleiman — <code>ktd.one</code>-palvelin- ja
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
                logs), and <strong>Google</strong> (public calendar feed and
                Drive attachments; fonts are self-hosted at build time). The City
                of Vantaa is the data controller for school calendar and staff
                data.
              </p>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
