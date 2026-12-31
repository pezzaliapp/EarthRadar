# EarthRadar — PezzaliAPP

> *La Terra dallo spazio in tempo reale. Tutto quello che si muove sopra e sotto la superficie, live.*
>
> *Earth from space, in real time. Everything moving above and below the surface, live.*

[![Deploy](https://github.com/pezzaliapp/EarthRadar/actions/workflows/deploy.yml/badge.svg)](https://github.com/pezzaliapp/EarthRadar/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-cyan.svg)](LICENSE)
[![PWA](https://img.shields.io/badge/PWA-installable-magenta)](https://www.alessandropezzali.it/EarthRadar/)
[![Tests](https://img.shields.io/badge/tests-940%2B-brightgreen)](https://github.com/pezzaliapp/EarthRadar/actions)

🌐 **Live**: https://www.alessandropezzali.it/EarthRadar/
☄️ **Sister apps**: [MeteorWatch](https://github.com/pezzaliapp/MeteorWatch) · [CubeSat Constellation](https://github.com/pezzaliapp/CubeSat_Constellation)

## Screenshots

| 2D map: VIIRS, earthquakes, active fires | 3D globe with day/night terminator |
| --- | --- |
| ![2D map](docs/screenshots/home-2d.jpg) | ![3D globe](docs/screenshots/home-3d.jpg) |

<p align="center"><img src="docs/screenshots/mobile.jpg" width="260" alt="EarthRadar on a phone"></p>

---

## English

EarthRadar is an open-source Progressive Web App (PWA) that aggregates **public USGS, NASA, NOAA, CelesTrak, FlyItalyADSB, Open-Meteo data** to give an at-a-glance view of what's happening on Earth right now — from space.

| Feature | Description |
|---|---|
| 🌐 **Dual view** | 2D map (Leaflet + NASA GIBS tiles) **and** 3D globe (Blue Marble + Black Marble night) — toggle anytime |
| 🌍 **Earthquakes** | USGS real-time GeoJSON, marker scaled by magnitude, severity traffic light |
| 🛰️ **Satellites** | True SGP4 propagation from CelesTrak TLE via `satellite.js`, 90-min ground track |
| ✈️ **Aircraft** | Real ADS-B/MLAT positions from the FlyItalyADSB network, through the EarthRadar gateway, with heading vectors |
| 🌦️ **Weather** | Open-Meteo current + precipitation radar overlay |
| 🔥 **Wildfires** | Yesterday's and today's heat detections from NASA GIBS (VIIRS, no key), or detailed NASA FIRMS hotspots with a `MAP_KEY` |
| 🌪️ **Natural events** | NASA EONET — hurricanes, eruptions, icebergs, floods |
| ☁️ **GIBS overlays** | Real-time clouds (GOES), surface temperature, aerosol, snow, sea ice |
| ⚡ **Lightning** | Average lightning density from NASA LIS (static climatology, not live) |
| 🛰️ **ISS Live** | Real-time position + ground track + day/night terminator |
| 🌑 **Day/night terminator** | Solar position computed client-side |
| 📷 **CAM — public webcams** | **CAM Explorer** (areas · map area · search) over ~4,800 cameras. **LIVE** = real HLS video: Caltrans (California), Iowa DOT, INGV Etna/Aeolian volcanoes and CNR-ISMAR Venice via GARR.tv. **SNAP** = periodically refreshed images: TfL London, Fintraffic Finland, Hong Kong TD. Video starts only on tap, one stream at a time, expandable/full-screen player, per-source licence and attribution, €0 (no keys, no proxy) |
| 📱 **PWA** | Offline cache, installable, mobile-first dark theme, glassmorphism |
| 🌍 **i18n** | Italian + English with browser auto-detection |
| 🔔 **Opt-in alerts** | Nearby M≥5 earthquakes, visible ISS passes |
| 🔗 **Sister-app deep links** | Click a satellite → opens it in CubeSat · link to MeteorWatch |

### Quick start

```bash
git clone https://github.com/pezzaliapp/EarthRadar.git
cd EarthRadar
npm install
cp .env.example .env  # optional: VITE_FIRMS_MAP_KEY
npm run dev           # → http://localhost:5173/EarthRadar/
```

```bash
npm run build         # tsc + vite build
npm run preview       # vite preview --port 4173
npm run lint
npm run test
```

#### Local setup — FIRMS map key (optional)

NASA FIRMS Active Fires (NRT) requires a **personal map key**. Each developer
should generate **their own**, free of charge:

1. Open <https://firms.modaps.eosdis.nasa.gov/api/map_key/>
2. Submit your email — the key arrives instantly
3. Paste it in `.env` as `VITE_FIRMS_MAP_KEY=<your-key>`
4. **Never commit your key** — `.env` is git-ignored and keys are user-bound

> The production deploy on GitHub Pages does **not** ship a key (it's a static
> frontend; each consumer brings their own). Without a key, the app falls back
> automatically to **NASA GIBS** heat detections (yesterday + today, no key) and shows a banner
> with a CTA to register a personal key.

### Architecture

- **React 18 + Vite + TypeScript** — strict mode, route-level code-splitting
- **TailwindCSS** dark-first, glassmorphism, custom palette (cyan #5cf0ff / magenta #ff5cd0)
- **Leaflet + react-leaflet** for the 2D map, **react-globe.gl + three.js** for the 3D globe
- **Zustand + persist** for state, versioned migrations on each schema bump
- **`satellite.js`** for SGP4/SDP4 propagation (no fake `INCLINATION`/`RA_OF_ASC_NODE` mapping)
- **vite-plugin-pwa (Workbox)**: 12+ origins with per-API caching strategies, manual `globIgnores` to keep the heavy 3D bundle out of the install precache
- **Vitest + Testing Library** — 940+ tests covering pure logic (formatters, deep links, SGP4 wrappers, pass predictor, ICS exporter, notifications) and component smoke (Home, Layout a11y)
- **NASA Blue Marble + Black Marble textures** hosted locally (`public/textures/`) to avoid CORS issues with the NASA CDN

### Deploy

A push to `main` triggers `.github/workflows/deploy.yml`:
1. `npm ci && npm run lint && npm run test && npm run build`
2. Upload `dist/` artifact
3. Deploy to GitHub Pages with CNAME `www.alessandropezzali.it`

### Automatic checks

- `ci.yml` runs lint, tests and build on every pull request.
- `source-health.yml` checks every data source once a day and keeps a single `stato-fonti` issue
  open while something is broken. Run it locally with `npm run sources`.
- GitHub pauses scheduled workflows after 60 days without repository activity: re-enable it from
  the **Actions** tab.

### Sister apps

EarthRadar is part of the **PezzaliAPP** family of educational tools. The three apps cross-link via deep links:

| App | What it answers | Link in |
| --- | --- | --- |
| [**MeteorWatch**](https://github.com/pezzaliapp/MeteorWatch) | "What's coming from space?" — NEO, fireball, reentry tracker | `?event=<type>&id=<id>` |
| [**EarthRadar**](https://github.com/pezzaliapp/EarthRadar) | "What's happening on Earth right now?" — multi-source live map | `?lat=&lon=&view=&layers=` |
| [**CubeSat Constellation**](https://github.com/pezzaliapp/CubeSat_Constellation) | "What does that orbit look like in 3D?" — TLE-driven 3D viewer | `?tle=<base64>&name=<name>` |

Click a satellite in EarthRadar → opens its TLE in CubeSat. Self-share copies the current map state. See [`src/lib/deepLinkBuilder.ts`](src/lib/deepLinkBuilder.ts).

### Credits

- USGS — Earthquake real-time GeoJSON
- NASA / JPL — GIBS (including LIS lightning climatology), EONET, FIRMS
- NOAA — GOES imagery via NASA GIBS
- CelesTrak — TLE data
- FlyItalyADSB — ADS-B/MLAT aircraft positions (CC BY-SA 4.0)
- Open-Meteo — Free weather and precipitation API
- wheretheiss.at — ISS live position
- RainViewer — precipitation radar
- OpenStreetMap contributors
- CAM LIVE — Caltrans (public domain unless otherwise indicated) · Iowa Department of Transportation (CC BY 4.0) · INGV – Osservatorio Etneo, doi:10.13127/etna/tvchn and doi:10.13127/aeolian/tvchn (CC BY 4.0) · CNR-ISMAR (CC BY 4.0) · video via GARR.tv
- CAM SNAP — Powered by TfL Open Data · Fintraffic / digitraffic.fi (CC BY 4.0) · Transport Department, HKSAR Government — DATA.GOV.HK
- hls.js (Apache-2.0) — video player

### License

[MIT](LICENSE) © 2026 Alessandro Pezzali

### Author

[PezzaliAPP](https://www.pezzaliapp.com) — Alessandro Pezzali

---

## Italiano

EarthRadar è una **PWA open-source** che aggrega dati pubblici **USGS, NASA, NOAA, CelesTrak, FlyItalyADSB, Open-Meteo** per dare a colpo d'occhio cosa sta succedendo sulla Terra adesso — vista dallo spazio.

| Feature | Descrizione |
|---|---|
| 🌐 **Doppia vista** | Mappa 2D (Leaflet + tile NASA GIBS) **e** globo 3D (Blue Marble + Black Marble notte) — toggle in qualsiasi momento |
| 🌍 **Terremoti** | USGS GeoJSON real-time, marker scalati per magnitudo, semaforo severità |
| 🛰️ **Satelliti** | Propagazione SGP4 vera da TLE CelesTrak via `satellite.js`, ground track 90 min |
| ✈️ **Aerei** | Posizioni ADS-B/MLAT reali dalla rete FlyItalyADSB, tramite il gateway EarthRadar, con vettori di rotta |
| 🌦️ **Meteo** | Open-Meteo corrente + overlay radar precipitazioni |
| 🔥 **Incendi** | Punti di calore di ieri e oggi da NASA GIBS (VIIRS, senza chiave), oppure hotspot dettagliati NASA FIRMS con una `MAP_KEY` |
| 🌪️ **Eventi naturali** | NASA EONET — uragani, eruzioni, iceberg, alluvioni |
| ☁️ **Overlay GIBS** | Nuvole real-time (GOES), temperatura superficie, aerosol, neve, ghiaccio |
| ⚡ **Fulmini** | Densità media dei fulmini da NASA LIS (climatologia statica, non live) |
| 🛰️ **ISS Live** | Posizione real-time + ground track + terminatore giorno/notte |
| 🌑 **Terminatore** | Posizione solare calcolata client-side |
| 📷 **CAM — webcam pubbliche** | **CAM Explorer** (aree · zona mappa · cerca) su ~4.800 camere. **LIVE** = vero video HLS: Caltrans (California), Iowa DOT, vulcani Etna ed Eolie INGV e CNR-ISMAR Venezia via GARR.tv. **SNAP** = immagini aggiornate periodicamente: TfL Londra, Fintraffic Finlandia, Hong Kong TD. Il video parte solo al tocco, uno stream alla volta, player espandibile/schermo intero, licenza e attribuzione per fonte, costo €0 (nessuna chiave, nessun proxy) |
| 📱 **PWA** | Cache offline, installabile, tema dark mobile-first, glassmorphism |
| 🌍 **i18n** | Italiano + inglese con auto-detection |
| 🔔 **Alert opzionali** | Terremoti M≥5 nelle vicinanze, passaggi ISS visibili |
| 🔗 **Deep link sister app** | Click su un satellite → lo apre in CubeSat · collegamento a MeteorWatch |

### Avvio rapido

```bash
git clone https://github.com/pezzaliapp/EarthRadar.git
cd EarthRadar
npm install
cp .env.example .env  # opzionale: VITE_FIRMS_MAP_KEY
npm run dev           # → http://localhost:5173/EarthRadar/
```

#### Setup locale — map key FIRMS (opzionale)

NASA FIRMS Active Fires (NRT) richiede una **map key personale**. Ogni
sviluppatore ne genera **una propria**, gratuita:

1. Apri <https://firms.modaps.eosdis.nasa.gov/api/map_key/>
2. Inserisci la tua email — la key arriva subito
3. Incollala in `.env` come `VITE_FIRMS_MAP_KEY=<la-tua-key>`
4. **Non committare mai la tua key** — `.env` è git-ignored e ogni key è
   nominale

> Il deploy in produzione su GitHub Pages **non** include una key (è un
> frontend statico, ognuno usa la sua). Senza key, l'app fa fallback
> automatico ai punti di calore **NASA GIBS** (ieri e oggi, senza key) e mostra un
> banner con la CTA per registrarne una.

### Avviso

> Strumento divulgativo basato su dati pubblici NASA / JPL / USGS / NOAA / CelesTrak / FlyItalyADSB / Open-Meteo / OpenStreetMap.
> **Non sostituisce sistemi ufficiali di protezione civile, navigazione aerea, sismologia, meteorologia operativa o difesa planetaria.**
> Le posizioni dei satelliti sono propagate da TLE pubblici e hanno incertezza tipica di km su orbite basse. I dati di traffico aereo dipendono dalla copertura dei ricevitori ADS-B.

### Licenza

[MIT](LICENSE) © 2026 Alessandro Pezzali

### Autore

[PezzaliAPP](https://www.pezzaliapp.com) — Alessandro Pezzali
