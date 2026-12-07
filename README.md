<p align="center">
  <img src="./public/tilu-logo.png" alt="Tikkurilan lukio" width="320" />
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

> **Vinkki Kiosk-ylläpitoon:** Koska `#1`, `#2` jne. käsitellään selaimessa (`window.location.hash`), kaikki näytöt lataavat palvelimelta samat välimuistitetut `/viikko`- ja `/kuukausi`-sivut salamannopeasti suoraan CDN:stä.

---

## Tietolähde

Kalenterin kaikki tapahtumatiedot ovat peräisin **Tikkurilan lukion julkisesta lukuvuosikalenterista** (*Tilu Lukuvuosi — Tikkurilan lukion opiskelijakalenteri*):

- **Julkinen selaimen kalenterinäkymä:** [Tikkurilan lukion lukuvuosikalenteri (Google Calendar)](https://calendar.google.com/calendar/u/0/newembed?src=oppivantaa.fi_7f3lhu30ajgshfiss02pb6cqkk@group.calendar.google.com&ctz=Europe/Helsinki)
- **Julkinen iCal-syöte (`.ics`):** `https://calendar.google.com/calendar/ical/oppivantaa.fi_7f3lhu30ajgshfiss02pb6cqkk%40group.calendar.google.com/public/basic.ics`

Aikavyöhykkeenä käytetään aina **`Europe/Helsinki`**. Voit tarvittaessa korvata `.ics`-osoitteen ympäristömuuttujalla `TILU_ICS_URL`.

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
- **Tekninen tuki:** [info@ktd.one](mailto:info@ktd.one)
- **Tikkurilan lukion yhteystiedot:** [tikkurilanlukio@vantaa.fi](mailto:tikkurilanlukio@vantaa.fi)
