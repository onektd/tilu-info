import type { Metadata } from "next";
import Link from "next/link";
import { KtdLogo } from "@/components/KtdLogo/KtdLogo";
import { TiluLogo } from "@/components/TiluLogo/TiluLogo";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Evästeet, tietosuoja & ehdot — Tikkurilan lukio",
  description:
    "Tilu Info -palvelun ei-kaupallinen luonne, vastuunrajoitus, tietosuoja, paikallinen tallennus ja käyttöehdot.",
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
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9.75 3.75L5.5 8l4.25 4.25" />
            </svg>
            <span>Takaisin kalenteriin</span>
          </Link>
        </header>

        <main className={styles.panel}>
          <header className={styles.header}>
            <h1 className={styles.title}>Evästeet, tietosuoja &amp; ehdot</h1>
            <p className={styles.subtitle}>Päivitetty 15.12.2026</p>
          </header>

          <div className={styles.noticeSections}>
            <section className={styles.noticeCard}>
              <h2 className={styles.noticeHeading}>
                1. Palvelun luonne, tarkoitus ja ei-kaupallisuus
              </h2>
              <p className={styles.noticeText}>
                Tilu Info on yksityishenkilön ylläpitämä,{" "}
                <strong>
                  täysin ei-kaupallinen opiskelu-, harraste- ja kehitysprojekti
                </strong>
                , joka on tehty helpottamaan koulun julkisten arkitietojen
                tarkastelua. Palvelulla ei tavoitella taloudellista hyötyä, eikä
                sillä ole mainoksia tai maksullisia ominaisuuksia.
              </p>
              <p className={styles.noticeText}>
                Tilu Info <strong>ei ole</strong> Tikkurilan lukion, Vantaan
                kaupungin, Vantti Oy:n, CGI Suomi Oy:n eikä Opetushallituksen
                (Wilma) virallinen palvelu, viestintäkanava tai toimeksianto.
                Palvelun käyttö on täysin vapaaehtoista.
              </p>
            </section>

            <section className={styles.noticeCard}>
              <h2 className={styles.noticeHeading}>
                2. Vastuunrajoitus ja tietojen oikeellisuus (sellaisenaan)
              </h2>
              <p className={styles.noticeText}>
                Kaikki palvelussa esitettävät tiedot — mukaan lukien lukuvuoden
                tapahtumat, koepäivät, tilatiedot, ruokailuvuorot, kanslian
                aukioloajat, henkilökunnan yhteystiedot, ruokalistat,
                ruokavaliomerkinnät, ainesosat ja ravintoarvot — noudetaan
                automaattisesti ulkoisista julkisista lähteistä ja esitetään{" "}
                <strong>sellaisenaan (as is) ilman takuuta</strong> niiden
                virheettömyydestä, täydellisyydestä, ajantasaisuudesta tai
                keskeytyksettömästä toiminnasta. Välimuistit, automaattinen
                jäsentely tai lähdejärjestelmien muutokset voivat aiheuttaa
                viiveitä tai virheitä.
              </p>
              <p className={styles.noticeText}>
                <strong>
                  Wilma ja koulun viralliset kanavat ovat aina ensisijainen ja
                  sitova tietolähde.
                </strong>{" "}
                Käyttäjän tulee aina tarkistaa kriittiset aikataulut (kuten
                kokeet ja ylioppilaskirjoitukset) Wilmasta.{" "}
                <strong>
                  Vakavista ruoka-aineallergioista tai erityisruokavalioista
                  kärsivien tulee aina varmistaa ruoan soveltuvuus suoraan
                  koulun keittiöhenkilökunnalta.
                </strong>
              </p>
              <p className={styles.noticeText}>
                Ylläpitäjän vahingonkorvausvastuu rajoittuu pakottavan Suomen
                lainsäädännön sallimaan enimmäislaajuuteen. Ylläpitäjä ei vastaa
                mistään välittömistä tai välillisistä vahingoista, jotka
                aiheutuvat vanhentuneista tai virheellisistä lähdetiedoista,
                palvelukatkoista tai palveluun luottamisesta.
              </p>
            </section>

            <section className={styles.noticeCard}>
              <h2 className={styles.noticeHeading}>
                3. Tietosuoja, lokitiedot ja paikallinen tallennus
              </h2>
              <p className={styles.noticeText}>
                Palvelu ei vaadi kirjautumista eikä kerää käyttäjätilejä,
                henkilörekisteriä, kävijäanalytiikkaa tai seurantaprofiileja.
                Sivusto ei aseta seuranta-, analytiikka- tai mainosevästeitä eikä
                käytä <code>sessionStorage</code>-tallennusta.
              </p>
              <p className={styles.noticeText}>
                Kuten missä tahansa verkkopalvelussa, tavalliset HTTP-pyynnöt
                välittävät automaattisesti teknisiä yhteystietoja (IP-osoite,
                selain- ja laitetiedot <code>User-Agent</code>-tunnisteen
                kautta, pyydetty polku ja aikaleima) tietoturvan ja
                toimivuuden varmistamiseksi infrastruktuurin tarjoajille:{" "}
                <strong>Cloudflare</strong> (DNS, CDN ja tietoturva),{" "}
                <strong>Vercel</strong> (isännöinti, palvelinsuoritus ja
                pyyntölokit) sekä <strong>ktd.one</strong> (verkkotunnus ja
                sähköpostiyhteydet).
              </p>
              <p className={styles.noticeText}>
                Palvelin ja välitysrajapinnat hakevat julkisia tietoja
                seuraavista lähteistä: <strong>Google</strong> (julkinen
                Google-kalenterisyöte ja Google Drive -liitteet; käytettävä
                Geist-fontti pakataan käännösvaiheessa eikä sitä ladata
                Googlen palvelimilta käytön aikana),{" "}
                <strong>Vantaan kaupunki / Palvelukartta &amp; Tikkurilan lukio</strong>{" "}
                (julkinen Toimipisterekisteri- / Palvelukartta-rajapinta{" "}
                <code>api.hel.fi/servicemap/v2/</code> yhteystiedoille sekä{" "}
                <code>tikkurilanlukio.vantaa.fi</code> kanslian
                aukioloajoille) sekä{" "}
                <strong>Vantti Oy / CGI Suomi Oy</strong> (julkinen CGI Aromi
                -ruokalistapalvelu <code>aromimenu.cgisaas.fi</code>, kohde{" "}
                <em>TikkurilaKO / Lukio 2. aste</em>,{" "}
                <code>/api/aromi</code>-välityspyynnön kautta).
              </p>
              <p className={styles.noticeText}>
                Sähköisen viestinnän palveluista annetun lain (917/2014) 205 §:n
                mukaisesti selaimen paikallista tallennustilaa (
                <code>localStorage</code>) käytetään yksinomaan teknisesti
                välttämättömään ja toiminnalliseen välimuistiin verkkoliikenteen
                vähentämiseksi sekä sivujen nopeuttamiseksi:
              </p>
              <ul className={styles.noticeList}>
                <li>
                  <code>tilu:calendar:v1</code> — kalenteritapahtumat ja
                  perioditiedot (säilytysaika enintään 7 vuorokautta)
                </li>
                <li>
                  <code>tilu:kanslia:v2</code> — kanslian aukioloajat ja
                  henkilökunnan julkiset yhteystiedot (enintään 24 tuntia)
                </li>
                <li>
                  <code>tilu:ruokavuorot:v1:*</code> — jäsennetyt
                  ruokailuvuorot (enintään 7 vuorokautta)
                </li>
                <li>
                  <code>tilu:lunch-menu:v2:*</code> — viikoittaiset ruokalistat
                  (enintään 1 tunti)
                </li>
                <li>
                  <code>tilu:lunch-nutrients:v1:*</code> — ruokalajien
                  ainesosat ja ravintosisällöt (enintään 24 tuntia)
                </li>
              </ul>
              <p className={styles.noticeText}>
                Voit tyhjentää kaikki tallennetut välimuistit milloin tahansa
                selaimesi asetuksista poistamalla sivustokohtaiset tiedot.
              </p>
              <p className={styles.noticeText}>
                <strong>Julkiset henkilöstötiedot ja GDPR:</strong> Osioissa{" "}
                <code>/henkilokunta</code> ja <code>/kiosk/kanslia</code>{" "}
                esitettävät henkilökunnan tiedot (vain nimi, tehtävänimike,
                työsähköposti ja työpuhelinnumero — ei valokuvia tai
                yksityiselämän tietoja) haetaan yksinomaan Vantaan kaupungin
                julkisesta Palvelukartta-rajapinnasta (
                <code>api.hel.fi/servicemap/v2/unit/19274/</code>) ja kanslian
                aukioloajat koulun verkkosivulta (
                <code>tikkurilanlukio.vantaa.fi</code>) työtehtäviin liittyen. Alkuperäisen henkilöstö- ja
                kalenteritiedon rekisterinpitäjänä toimii Vantaan kaupunki.
                Käsittelyn oikeusperuste on yleisen tietosuoja-asetuksen (GDPR) 6
                artiklan 1 kohdan f alakohdan mukainen{" "}
                <strong>oikeutettu etu</strong> tarjota opiskelijoille ja
                henkilökunnalle helppokäyttöinen kooste valmiiksi julkisista
                asiointiyhteystiedoista. Palvelin päivittää tiedot tunnin välein
                (CDN-välimuisti 15 minuuttia), ja vara- sekä selainvälimuistit
                vanhenevat viimeistään 24 tunnissa; hakukoneindeksointi on
                estetty (<code>robots.txt</code> ja <code>noindex</code>). Jos
                havaitset tiedoissa virheen tai haluat vastustaa tietojesi
                näyttämistä (GDPR 21 art.) ja poistaa ne Tilu Infosta, ota
                yhteyttä osoitteeseen{" "}
                <a href="mailto:hello@ktd.one" className={styles.inlineLink}>
                  hello@ktd.one
                </a>
                .
              </p>
            </section>

            <section className={styles.noticeCard}>
              <h2 className={styles.noticeHeading}>
                4. Immateriaalioikeudet ja ulkoiset linkit
              </h2>
              <p className={styles.noticeText}>
                Tilu Infon oma lähdekoodi on julkaistu avoimella{" "}
                <strong>MIT-lisenssillä</strong>. Tikkurilan lukion, Vantaan
                kaupungin, Vantti Oy:n, CGI Suomi Oy:n ja muiden kolmansien
                osapuolten nimet, tavaramerkit, logot ja alkuperäisaineistot
                kuuluvat niiden oikeudenhaltijoille.
              </p>
              <p className={styles.noticeText}>
                Palvelu voi sisältää linkkejä ulkoisiin verkkopalveluihin
                (esimerkiksi Wilma, Google Kalenteri ja CGI Aromi). Tilu Info ei
                vastaa ulkoisten sivustojen sisällöstä, saatavuudesta tai
                tietosuojakäytännöistä.
              </p>
            </section>

            <section className={styles.noticeCard}>
              <h2 className={styles.noticeHeading}>
                5. Sovellettava laki ja yhteystiedot
              </h2>
              <p className={styles.noticeText}>
                Tähän palveluun ja näihin ehtoihin sovelletaan{" "}
                <strong>Suomen lakia</strong>. Mahdolliset kysymykset,
                virheilmoitukset sekä tietojen oikaisu- ja poistopyynnöt voi
                lähettää sähköpostitse osoitteeseen{" "}
                <a href="mailto:hello@ktd.one" className={styles.inlineLink}>
                  hello@ktd.one
                </a>
                .
              </p>
            </section>

            <section className={styles.noticeCard}>
              <h2 className={styles.noticeHeading}>
                6. Summary in English
                <span className={styles.noticeHeadingEn}>
                  Unofficial status &amp; GDPR
                </span>
              </h2>
              <p className={styles.noticeText}>
                Tilu Info is an independent, non-commercial utility project by
                ktd.one and is <strong>not</strong> an official service of
                Tikkurilan lukio, the City of Vantaa, Vantti Oy, or Wilma.
                Official schedules are always published in{" "}
                <strong>Wilma</strong>, and severe food allergies must always be
                verified directly with kitchen staff.
              </p>
              <p className={styles.noticeText}>
                <strong>Staff Directory (GDPR):</strong> Only public work
                contact fields (name, job title, work email, work phone) are
                fetched from Vantaa&apos;s public Palvelukartta API (
                <code>api.hel.fi/servicemap/v2/unit/19274/</code>) and office
                opening hours from <code>tikkurilanlukio.vantaa.fi</code> under{" "}
                <strong>legitimate interest</strong> (GDPR Art. 6(1)(f)) to
                surface public school office contacts. Data refreshes hourly on
                the server (15 min CDN), and fallback/browser caches expire
                within 24 hours. Search indexing is blocked via{" "}
                <code>noindex</code> and <code>robots.txt</code>. Staff members
                may request correction or removal (GDPR Art. 21) at any time via{" "}
                <a href="mailto:hello@ktd.one" className={styles.inlineLink}>
                  hello@ktd.one
                </a>
                .
              </p>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
