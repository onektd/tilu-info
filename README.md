<p align="center">
  <img src="./public/favify-icons/assets/favicon.svg" alt="Tikkurilan lukio" width="120" />
</p>

<h1 align="center">Tilu Info — Tikkurilan lukion infonäytöt ja kalenteri</h1>

<p align="center">
  Vaaleateemainen, kevyt ja välimuistisuojattu <strong>Next.js</strong>-infonäyttö- ja kalenterisovellus Tikkurilan lukion <strong>Kiosk</strong>-näytöille ja opiskelijoille.<br />
  Tuotanto-osoite: <a href="https://tilu-kalenteri.vercel.app"><strong>tilu-kalenteri.vercel.app</strong></a>
</p>

---

## Yleiskuva

Tämä sovellus (`tilu-info`) esittää Tikkurilan lukion julkisen opiskelijakalenterin (*Tilu Lukuvuosi*) selkeässä vaaleassa näkymässä ilman Google Developer API -avaimia. Koska koulun Kiosk-näytöt vaihtavat näkymiä 15–30 sekunnin syklillä, sovellus hyödyntää Next.js:n palvelinvälimuistia (`15 min`) sekä Vercelin Edge CDN -välimuistia, jolloin näyttöjen lataukset eivät kuormita Google-kalenteria eivätkä Vercelin rajapintoja.

### Ominaisuudet
- **Live-näkymä (`/live`)**: Kuluva viikko, korostettu päivän nosto ja automaattinen siirtymä seuraavaan viikkoon 30 sekunnin syklissä.
- **Viikkonäkymä (`/viikko#1`, `/viikko#2`, …)**: Näyttää arkipäivät (Ma–Pe) ja ottaa viikonlopun (La–Su) mukaan automaattisesti vain silloin, kun viikonlopulle on merkitty tapahtumia.
- **Kuukausinäkymä (`/kuukausi#1`, `/kuukausi#2`, …)**: Koko ruudun kuukausiruudukko ISO-viikkonumeroilla (`Vko`) ja värikoodatuilla tapahtumilla.
- **Kanslianäkymä (`/kanslia`)**: Näyttää kanslian henkilökunnan yhteystiedot (puhelin, sähköposti, Wilma) sekä ajantasaisen aukiolotilan (`Avoinna nyt` / `Suljettu`). Päivittyy automaattisesti Vantaan sivuilta ja tunnistaa päättöviikon (`Palkki 1–7`) kalenterista.
- **Perioditunnistus (`Periodi 1–5`)**: Poimii meneillään olevan jakson suoraan yläpalkin otsikon viereen, jotta päiväsarakkeet pysyvät siisteinä.
- **15 sekunnin automaattivieritys**: Jos yksittäisellä päivällä on enemmän tapahtumia kuin ruudulle mahtuu, sarake vierittyy pehmeästi alaspäin 15 sekunnin Kiosk-syklin sisällä ilman näkyvää vierityspalkkia.
- **Vaaka- ja pystynäyttöjen tuki**: Optimoitu erikseen sekä `16:9` Full HD (`1920×1080`) vaakanäytöille että `9:16` (`1080×1920`) pystynäytöille.

---

## Reitit ja Kiosk-käyttö

| Reitti | Kuvaus |
| :--- | :--- |
| `/` | Etusivu, pikavalinnat viikkoihin ja kuukausiin, Kiosk-URL-kopiointi sekä kuluvan päivän tapahtumat |
| `/live` | Animoitu live-viikkonäkymä Kiosk-näytöille |
| `/viikko#1` | Kuluva viikko (`/viikko` ilman `#`-osaa ohjaa samaan näkymään) |
| `/viikko#2` | Seuraava viikko (`#3` = kahden viikon päästä jne.) |
| `/kuukausi#1` | Kuluva kuukausi (`/kuukausi` ilman `#`-osaa ohjaa samaan näkymään) |
| `/kuukausi#2` | Seuraava kuukausi (`#3` = kahden kuukauden päästä jne.) |
| `/kanslia` | Kanslian henkilökunnan yhteystiedot ja aukioloajat (tukee myös `?border=px`-reunusta) |

### Kiosk-kyselyparametrit
- `?fadein=true` — KTD-viivapiirrosintro valkoisella pohjalla sivun latauksen alussa, joka häivyttää suoraan valmiiseen näkymään ilman välähdystä (toimii kaikilla reiteillä, esim. `/live?fadein=true` tai `/viikko?fadein=true#1`).
- `?border=<px>` — Lisää näytön reunoille turvareunuksen (`0–240` px) TV-overscania varten.
- `?cycle=<s>` — Määrittää `/live`-näkymän kiertosyklin pituuden sekunteina (`10–300` s, oletus `30` s).

> **Vinkki Kiosk-ylläpitoon:** Koska `#1`, `#2` jne. käsitellään selaimessa (`window.location.hash`), kaikki näytöt lataavat palvelimelta samat välimuistitetut `/viikko`- ja `/kuukausi`-sivut salamannopeasti suoraan CDN:stä.

---

## Tietolähde

Kalenterin kaikki tapahtumatiedot ovat peräisin **Tikkurilan lukion julkisesta lukuvuosikalenterista** (*Tilu Lukuvuosi — Tikkurilan lukion opiskelijakalenteri*):

- **Julkinen selaimen kalenterinäkymä:** [Tikkurilan lukion lukuvuosikalenteri (Google Calendar)](https://calendar.google.com/calendar/u/0/newembed?src=oppivantaa.fi_7f3lhu30ajgshfiss02pb6cqkk@group.calendar.google.com&ctz=Europe/Helsinki)
- **Julkinen iCal-syöte (`.ics`):** `https://calendar.google.com/calendar/ical/oppivantaa.fi_7f3lhu30ajgshfiss02pb6cqkk%40group.calendar.google.com/public/basic.ics`

Aikavyöhykkeenä käytetään aina **`Europe/Helsinki`**. Voit tarvittaessa korvata `.ics`-osoitteen ympäristömuuttujalla `TILU_ICS_URL`.

### Kanslian tietolähde ja toimintaperiaate (`/kanslia`)

`/kanslia`-sivu hakee tiedot automaattisesti kahdesta paikasta:

1. **Henkilökunta ja aukioloajat (`vantaa.fi`)**: Palvelin hakee sivun `https://tikkurilanlukio.vantaa.fi/fi/tikkurilan-lukion-yhteystiedot` (`TILU_KANSLIA_URL` korvaa haluttaessa), välimuistittaa sen Next.js:llä (`1 h` uudelleenhaku + varavälimuisti) ja poimii taulukoista kaikki sallitut tehtävänimikkeet sekä normaali- ja päättöviikon aukioloajat.
2. **Päättöviikon automaattinen tunnistus**: Sivu tarkistaa lukuvuosikalenterista kuluvan viikon (Ma–Pe) tapahtumat. Jos viikolla on yksikin `Palkki 1–7` -tapahtuma, näkymä aktivoi automaattisesti **Päättöviikot**-aukioloajat (`Voimassa / Active`) ja laskee niistä reaaliaikaisen `Avoinna nyt` / `Kanslia on kiinni` -tilan Helsingin ajan mukaan.

### Henkilökunnan lisääminen tai piilottaminen (`/kanslia`)

Henkilökunnan suodatusta hallitaan tiedostossa `src/lib/kanslia-parser.ts`:

1. **Uuden tehtävänimikkeen lisääminen** (esim. `Apulaisrehtori`):
   Lisää nimikettä vastaava säännöllinen lauseke `INCLUDED_ROLE_PATTERNS`-listaan:
   ```ts
   export const INCLUDED_ROLE_PATTERNS: RegExp[] = [
     /sihteeri/i,
     /apulaisrehtori/i,
   ];
   ```
   *(Valinnainen)* Jos haluat lisätä myös englanninkielisen käännöksen uudelle nimikkeelle, tarkista `translateRoleToEn()`-funktio tiedostossa `src/components/KansliaBoard.tsx`.

2. **Yksittäisen henkilön piilottaminen** (esim. `Apulaisrehtori Marianne`):
   Lisää henkilön nimi tai rooli + nimi -yhdistelmä `EXCLUDED_PEOPLE`-listaan (kirjainkoolla ei ole väliä):
   ```ts
   export const EXCLUDED_PEOPLE: string[] = [
     "Apulaisrehtori Marianne",
   ];
   ```

---

## Uuden Kiosk-sivun lisääminen (`KioskFrame`)

Kaikki kiosk-näkymät (`/live`, `/viikko`, `/kuukausi`, `/kanslia`) käyttävät yhteistä `src/components/KioskFrame.tsx`-kehystä. Se hallitsee `?border=px`-reunuksen, ulkoreunukset (`--kiosk-pad-x/y`), välit (`--kiosk-gap`), kulmat (`--kiosk-panel-radius`, squircle) ja yläpalkin (`DisplayHeader`) korkeuden, joten uusi sivu näyttää ja käyttäytyy samalla tavalla kuin muut.

```tsx
"use client";

import { useKioskState } from "@/lib/use-kiosk-clock";
import { BilingualText } from "./BilingualText";
import { KioskFrame } from "./KioskFrame";
import styles from "./MyBoard.module.css";

export function MyBoard({ payload }: { payload: CalendarPayload }) {
  const { safeBorderPx, nowParts } = useKioskState(payload.generatedAtIso);

  return (
    <KioskFrame
      safeBorderPx={safeBorderPx}
      title={<BilingualText fi="Otsikko" en="Title" />}
      nowParts={nowParts}
    >
      {/* Sisältö täyttää kehyksen jäljelle jäävän tilan */}
      <section className={styles.content}>…</section>
    </KioskFrame>
  );
}
```

Säännöt: älä määrittele omaa `.viewport`-luokkaa, omaa `?border`-paddingia tai omia ulkoreunuksia. Käytä paneeleissa `gap: var(--kiosk-gap)` ja `border-radius: var(--kiosk-panel-radius); corner-shape: squircle;`.

---

## Paikallinen kehitys

```bash
# Asenna riippuvuudet
npm install

# Käynnistä kehityspalvelin (http://localhost:3000)
npm run dev

# Aja yksikkötestit, tyyppitarkistus ja linttaus
npm test
npx tsc --noEmit
npm run lint

# Rakenna tuotantoversio
npm run build
npm run start
```

---

## Ylläpito ja yhteystiedot

- **Kalenteripalvelu ja tekninen toteutus:** [ktd.one](https://ktd.one)
- **Tekninen tuki:** [hello@ktd.one](mailto:hello@ktd.one)
- **Tikkurilan lukion yhteystiedot:** [tikkurilanlukio@vantaa.fi](mailto:tikkurilanlukio@vantaa.fi)
