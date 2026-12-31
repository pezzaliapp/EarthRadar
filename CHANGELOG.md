# Changelog

All notable changes to EarthRadar are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### Fixed — alluvioni sul globo 3D

- Le aree alluvionate NASA EONET sono disegnate **solo dove sono davvero**: prima il globo le
  leggeva al rovescio e colorava di blu quasi tutta la Terra.

### Fixed — webcam dell'Iowa di nuovo visibili

- L'Iowa DOT ha spostato i video su `video.iowadot.gov`: l'app usa i **nuovi indirizzi ufficiali** e
  l'elenco è rigenerato con le 618 webcam che rispondono (prima 658, in gran parte mute).

### Fixed — pulsanti +/− sopra il pannello RainViewer

- I pulsanti dello zoom sono **in alto a destra** e non coprono più il pannello del radar pioggia;
  sui telefoni stanno sotto il pulsante dei layer e dietro la scheda delle webcam.

### Added — titoli e anteprime dei link

- Ogni pagina ha **titolo e descrizione** propri (IT/EN nella scheda del browser, italiano nelle
  anteprime) e un'immagine per i link condivisi (`public/og-image.jpg`, 1200×630).

### Fixed — pagine interne aperte direttamente

- Anomalia, Educa, Radar e Info rispondono **200** invece di 404: la build pubblica un file per
  ogni pagina. Il redirect di `404.html` resta per gli indirizzi sconosciuti.

### Fixed — il layer fulmini non copre più la mappa di nero

- Le zone senza dati, nere nelle immagini NASA, ora sono **trasparenti**: sotto si vedono la mappa
  e gli altri layer.

### Fixed — testi su fulmini e fonti

- Il pannello fulmini dice che è una **media storica**, non dati live, e non promette più una
  versione futura; tolta NASA EPIC dalle fonti nella pagina Info perché non è usata.

### Fixed — fonti nella sezione Educa

- Gli aerei citano **FlyItalyADSB** (CC BY-SA 4.0) al posto di OpenSky; incendi e voce WMS spiegano
  il servizio NASA GIBS usato oggi.

### Docs — README e licenza

- Aggiunti il file `LICENSE` (MIT, già dichiarata) e gli screenshot; il README descrive le fonti
  attuali (FlyItalyADSB, incendi NASA GIBS, climatologia dei fulmini).

### Changed — GOES live senza zone vuote

- Dove GOES-East non arriva (Europa compresa) si vede lo sfondo **VIIRS del giorno prima**, con una
  nota nel pannello dei layer.

### Fixed — sfondo sopra i livelli

- Cambiando sfondo, o quando GOES si aggiorna, lo sfondo non copre più incendi, neve, aerosol e gli
  altri livelli a immagini.

### Fixed — incendi attivi senza chiave

- NASA ha ritirato `MODIS_Fires_All`: gli incendi ora arrivano dal **WMS di NASA GIBS** (VIIRS
  NOAA-20, senza chiave), con i punti di calore di ieri e di oggi sulla mappa 2D.

### Fixed — GOES live spesso vuoto

- Lo sfondo GOES GeoColor usa l'**ultima immagine davvero pubblicata** da NASA GIBS (elenco orari
  WMTS), invece di stimarne l'orario; si aggiorna da solo quando ne esce una nuova.

### Fixed — sfondi NASA, satelliti e orario meteo

- **Mappa 2D senza sfondo**: VIIRS Suomi NPP e MODIS Terra non pubblicano più immagini recenti su
  GIBS; ora si usano VIIRS NOAA-20 e MODIS Aqua.
- **Overlay GIBS in errore 400**: aerosol (`MODIS_Combined_Value_Added_AOD`), neve
  (`VIIRS_NOAA20_NDSI_Snow_Cover`), ghiaccio marino (`GHRSST_L4_MUR_Sea_Ice_Concentration`).
  Il fallback incendi `MODIS_Fires_All` resta da sostituire.
- **Posizione dei satelliti**: l'epoca CelesTrak (UTC senza `Z`) era letta come ora locale,
  con 1–2 ore di errore orbitale in Italia; anche il BSTAR era 100 volte troppo piccolo.
- **Satelliti con catalogo oltre 99999**: ora compaiono (codifica Alpha-5).
- **Orario meteo**: corretto per i punti in un fuso diverso da quello del browser.
- `react-router-dom` 6.30.6 (ultima 6.x); gli avvisi di sicurezza rimasti sono risolti solo nella 7.x.

### Changed — gateway aerei: budget globale della chiave FlyItalyADSB (gateway 0.4.0)

Dal 27/10/2026 la chiave FlyItalyADSB ha limiti per chiave (30 richieste/min, 300.000/mese,
raggio ≤ 500 km). Il gateway (`workers/aircraft-gateway/`) ora chiede un permesso a un
**Durable Object unico** (backend SQLite, incluso nel piano Workers Free) prima di ogni chiamata
upstream:

- finestre mobili: ≤ 4 in 10 s, ≤ 24 in 60 s, ≤ 9.500 in 24 h, ≤ 285.000 in 30 giorni
  (qualunque periodo di 31 giorni ≤ 294.500, comunque si definisca il mese);
- fail closed: Durable Object irraggiungibile, lento o in errore → nessuna chiamata al
  provider, fotografia stale o 503 `budget_unavailable`; quota esaurita → 503
  `upstream_budget` con `Retry-After`;
- 429 del provider → pausa globale per tutti i data center;
- freschezza adattiva: 30 s invariati in condizioni normali, 60/120 s solo oltre l'80%/95% di
  una quota (il frontend si allinea già a `ttlS`);
- raggio massimo invariato a 150 NM; nessuna modifica a mappa, globo 3D o Radar Mode.
- rollback: `wrangler rollback` non attraversa la migrazione del Durable Object; procedura
  documentata (arresto d'emergenza via secret, rollback fra 0.4.x, branch
  `rollback/gateway-0.3.1-compat` con classe inerte);
- quota reale protetta: test con rete bloccata, `npm run dev` contro un provider finto,
  `npm run measure` solo con conferma esplicita; test `zeroCost` su `wrangler.toml`;
- vincolo **costo zero** documentato in `CLAUDE.md`.

### Added — controlli automatici

- **CI sulle pull request** (`ci.yml`): lint, test e build in parallelo prima del merge.
- **Controllo giornaliero delle fonti** (`source-health.yml`, `npm run sources`): usa URL e parser
  dell'app; se una fonte è guasta o ferma apre una sola issue `stato-fonti`, la aggiorna quando
  cambia qualcosa e la chiude quando torna tutto a posto. Non consuma quota FlyItalyADSB.

## [1.3.0] — 2026-09-28

### Added — CAM: webcam pubbliche LIVE + SNAP

- **Layer CAM** (OFF a ogni avvio, mai salvato ON) e **CAM Explorer**: filtro TUTTE / 🔴 LIVE /
  📷 SNAP combinato con Aree (generate dalle fonti), Zona mappa (ordine per distanza) e Cerca
  (locale). Elenco virtualizzato, miniature lazy (max 4 in parallelo), nessun video nella lista.
- **Catalogo statico** `public/cam/cams-v2.json` (circa 4.800 camere, nessun URL: solo
  riferimenti validati e ricostruiti su host in allowlist HTTPS), generato a mano con
  `npm run cams`; gli stream LIVE entrano solo se verificati attivi durante la generazione.
- **LIVE** (vero video HLS): Caltrans (California), Iowa DOT (CC BY 4.0), INGV – Osservatorio
  Etneo Etna ed Eolie (CC BY 4.0, doi:10.13127/etna/tvchn, doi:10.13127/aeolian/tvchn) e
  CNR-ISMAR Venezia (CC BY 4.0), entrambi via GARR.tv.
- **SNAP** (immagini periodiche): TfL JamCams, Fintraffic Digitraffic, Hong Kong TD.
- **Player LIVE**: parte solo su "GUARDA IN DIRETTA", un solo stream alla volta, HLS nativo su
  Safari/iOS e hls.js (Apache-2.0, caricato solo al tap) altrove; stop alla chiusura, a CAM OFF
  e a pagina nascosta; stop automatico dopo 3 minuti con "Continua LIVE"; vista video
  espandibile e schermo intero sullo stesso stream.
- **Mappa 2D e globo 3D**: cluster a griglia (badge a dimensione fissa), piccolo indicatore
  rosso per le LIVE.
- **Callout Home** "NEW · 📷 CAM".
- Attribuzioni e licenze per fonte nella scheda camera; licenza hls.js in `public/licenses/`.
- Costo €0: nessuna API key, nessun backend, proxy o Worker per CAM.
- Audit tecnici/legali: `CAM-AUDIT-R1.md`, `CAM-LIVE-AUDIT-R1.md`, `CAM-LIVE-EUROPE-AUDIT-R1.md`.

### Changed — aerei

Traffico aereo reale tramite il gateway EarthRadar (`https://aircraft.alessandropezzali.it`,
provider FlyItalyADSB, CC BY-SA 4.0). Il browser non conosce il provider né alcuna chiave.

### Changed — replay differito, freschezza e area coperta

- **Polling allineato alla cache del gateway**: la richiesta successiva parte subito dopo la
  scadenza della fotografia (ricezione − `Age` + `ttlS` + 1,5 s) invece che a +30 s dalla
  precedente. Prima un poll su due riceveva di nuovo la stessa fotografia (aggiornamento reale
  ogni ~60 s). La fetch usa `cache: 'no-cache'`: l'età arriva sempre dal gateway, mai da una
  copia nella cache HTTP del browser.
- **Freschezza onesta**: LIVE solo se la fotografia ha ≤ ttl + 5 s (età misurata con l'header
  `Age`, indipendente dall'orologio del client); oltre, "ritardo N s"; oltre 150 s nessun dato.
  Nel dettaglio: "Posizione rilevata N s fa" (età della singola posizione, distinta da quella
  della fotografia). Il frontend conserva anche `lastSeenS`.
- **Replay differito** al posto della transizione A→B di 1,5 s: la mappa mostra un orologio
  spostato indietro di ttl + 5 s (35 s); ogni aereo si muove in modo continuo sul cerchio
  massimo fra due osservazioni reali consecutive e si ferma esattamente sull'ultima. Nessun uso
  di velocità o rotta per le posizioni. Se il replay ha già superato A quando arriva B, riparte
  da A (posizione reale) senza balzi. Badge "LIVE · differita 35 s".
- **Reload**: la storia del replay è conservata solo in `sessionStorage` (≤ 150 s, stessa
  area) e usata unicamente come passato di una fotografia reale compatibile.
- **Area coperta**: anello discreto a 150 NM dal centro effettivo della richiesta (3D e 2D) e,
  a zoom ampio, "Traffico aereo entro 150 NM dall'area osservata · Avvicinati per esplorare
  un'altra area".

### Changed

- **Aerei: un solo poller condiviso** (`services/aircraftPoller.ts` + `store/aircraftStore.ts`)
  al posto delle 5 istanze indipendenti di `useAircraft` (Home, Globe3D, AircraftLayer,
  AircraftDetailPanel, RadarMode). Una richiesta alla volta, ogni 30 s, raggio 150 NM attorno
  all'area osservata; nessuna richiesta con layer spento o pagina nascosta; `Retry-After`
  rispettato (mai prima di 30 s).
- **Globo 3D**: simbolo aereo leggero orientato sulla rotta reale al posto dei cilindri;
  rotta assente → anello neutro; quota reale, nessun ripiego a 11 000 m; dimensione legata
  alla quota della camera. Movimento solo come transizione grafica di 1,5 s tra due posizioni
  reali ricevute, mai oltre l'ultima.
- **Badge** `FLYITALYADSB · LIVE` solo con dati freschi; dati stale mostrati come tali;
  senza dati "Traffico aereo temporaneamente non disponibile" (nessun fallback).
- **LADD/PIA**: solo l'id anonimo del gateway, pannello "Aeromobile riservato".
- Il globo 3D ora aggiorna il centro mappa a camera ferma (1 s): lo usano aerei e meteo.

### Fixed

- La vista iniziale del globo 3D non veniva applicata (effetto eseguito prima del montaggio
  del globo): il globo partiva da (0, 0).
- **Velo notturno 3D senza buchi**: la calotta notte era un poligono GeoJSON emisferico
  (raggio 90°) triangolato da three-globe; attraversando l'antimeridiano la triangolazione
  scartava triangoli e lasciava buchi a forma di triangolo/rombo con la texture diurna a
  vista. Ora è un guscio sferico con shader (`components/maps/nightShade.ts`): notte =
  angolo > 90° dal punto subsolare, continua anche ai poli e sull'antimeridiano. Il
  terminatore si aggiorna davvero ogni minuto (prima era calcolato una sola volta al mount).

### Removed

- Chiamate browser a OpenSky, rate limiter e fallback vuoto `opensky-empty.json`.
- Vettori velocità a 30 s (proiezione della posizione futura) e relativo toggle.

## [1.2.4] — 2026-08-18

Patch release. Ottimizzazione UX Home «map-first» su smartphone portrait.
Nessuna nuova dipendenza, zero costi, nessuna modifica a Anomalia/routing/PWA/
coordinate/bottom navigation.

### Changed

- **Home compatta su smartphone** (`src/pages/Home.tsx`): l'hero (titolo grande
  - paragrafo intro + banner «fase 1») era alto ~200 px e spingeva la mappa
    sotto la piega, costringendo a scorrere per raggiungere mappa e controlli. Ora
    su mobile l'hero mostra solo il **titolo (più piccolo) con il toggle 2D/3D
    inline**; intro e avviso «fase 1» restano visibili da `sm+` (tablet/desktop,
    esperienza invariata). L'altezza della mappa passa a **62vh su mobile** (era
    70vh: su iOS Safari il 70vh è calcolato sul viewport "large" ed eccedeva lo
    spazio visibile) restando **70vh su desktop**. Risultato: su iPhone portrait
    mappa e controlli overlay (zoom, «apri pannello layer», chip radar) sono
    immediatamente visibili senza scorrere.
- Il pannello RainViewer resta **collassato di default** su smartphone (chip
  «🌧 Radar pioggia», introdotto in 1.2.3), confermato dai test.

## [1.2.3] — 2026-08-18

Patch release. Ottimizzazione UX mobile del pannello radar precipitazioni.
Nessuna nuova dipendenza, zero costi, nessuna funzionalità rimossa.

### Changed

- **RainViewer collassabile su smartphone** (`src/components/panels/RainRadarControls.tsx`):
  in portrait (e in landscape a schermo basso) il pannello «Radar precipitazioni
  RainViewer» partiva sempre aperto e copriva gran parte della mappa,
  costringendo a scorrere o a ruotare il telefono. Ora su smartphone parte
  **collassato** come chip compatto «🌧 Radar pioggia» ancorato in basso a
  destra; un tocco apre il pannello completo (play/pausa, timeline, tempo
  relativo, opacità, **attribuzione RainViewer obbligatoria**), richiudibile con
  ✕. Su tablet/desktop resta aperto di default (esperienza invariata). Il chip
  è in basso a destra, il pulsante «Apri pannello layer» in alto a destra: non
  si sovrappongono. Touch target ≥ 44 px, safe-area rispettata, larghezza
  vincolata alla viewport (`max-w-[calc(100%-1rem)]`, nessun overflow X),
  nessuna interferenza con la bottom navigation. Nessuna funzione RainViewer
  rimossa.

## [1.2.2] — 2026-08-18

Patch release. Corregge due bug post-deploy distinti. Nessuna nuova dipendenza,
zero costi.

### Fixed

- **Home — «Invalid LatLng object: (NaN, NaN)»** (`src/lib/sgp4Lite.ts`,
  `src/utils/coords.ts` + guardie nei layer/store). Causa alla radice:
  `geodeticFromSatrec` restituiva `{lat, lon}` senza verificare `Number.isFinite`,
  quindi un TLE stale/decaduto produceva coordinate `NaN` consegnate come oggetto
  non-null; il consumer ISS (`smoothLat ?? null`) le lasciava passare perché
  `NaN` non è `null`, e la guardia `smoothLat === null` non le intercettava →
  `<Marker position={[NaN, NaN]}>` → eccezione Leaflet. Ora:
  - la propagazione SGP4 ritorna `null` (mai coordinate non finite);
  - nuova utility `coords.ts` (`isValidLat/Lon/LatLon`, `sanitizeCenter`,
    `filterValidLatLng`) applicata a **tutti** i confini Leaflet: ISS, satelliti,
    aerei, EONET, terminatore, `flyTo` della Home, centro `Map2D`;
  - lo store rifiuta centri e posizioni GPS non validi (NaN, undefined, fuori
    range) e sanitizza le coordinate legacy persistite da versioni precedenti;
  - la mancata disponibilità/negazione/scadenza del GPS non manda più in crash
    la Home: fallback sicuro (Reggio Emilia) o stato neutro.
- **Route `/anomaly` → 404 su GitHub Pages** (`public/404.html`, `index.html`,
  `src/lib/spaRedirect.ts`). L'accesso diretto o il refresh su una route React
  (es. `/EarthRadar/anomaly`) restituiva il 404 di GitHub Pages: il server
  statico non conosce la route e `navigateFallback` del service worker non può
  intervenire prima che il SW sia attivo. Soluzione: fallback SPA standard per
  GitHub Pages (tecnica spa-github-pages), che **mantiene gli URL puliti** e non
  richiede alcuna modifica al router:
  - `public/404.html` riscrive la route in `/EarthRadar/?/<route>` e ricarica
    index.html (file reale, 200);
  - uno snippet inline in `index.html` (eseguito prima del bundle) decodifica il
    path pulito prima che React Router parta — nessun reload, nessun loop;
  - logica pura testabile in `spaRedirect.ts`.
    URL finale invariato: `https://www.alessandropezzali.it/EarthRadar/anomaly`.

## [1.2.1] — 2026-08-18

Patch release. Correzione robusta dell'aggiornamento PWA: dopo una nuova
release gli utenti non restano più bloccati con HTML/chunk/service worker di
versioni diverse. Nessuna nuova dipendenza, zero costi.

### Fixed

- **Aggiornamento PWA / chunk obsoleti** (`src/lib/pwaUpdate.ts`,
  `src/main.tsx`, `src/components/common/ErrorBoundary.tsx`): il service worker
  `autoUpdate` (skipWaiting + clientsClaim + cleanupOutdatedCaches) poteva
  attivare la nuova build a metà sessione e cancellare la vecchia precache
  mentre la pagina "vecchia" era ancora in esecuzione; il successivo import di
  un chunk con hash precedente falliva con «Importing a module script failed»
  (iOS Safari) / «Failed to fetch dynamically imported module» (Chromium),
  perché il `registerSW.js` iniettato registrava soltanto il SW senza alcuna
  logica di reload. Ora:
  - al `controllerchange` (nuovo SW che prende il controllo) viene eseguito
    **un solo reload controllato** — mai al primo install;
  - gli errori di import dinamico innescano **un solo reload** guardato da
    `sessionStorage` con cooldown anti-loop; un normale errore runtime NON
    provoca reload;
  - `ErrorBoundary` distingue i chunk obsoleti (placeholder «Aggiornamento…» +
    reload automatico) dai crash reali (UI d'errore invariata);
  - viene inoltre gestito l'evento Vite `vite:preloadError`.
    L'aggiornamento resta automatico e non richiede all'utente di svuotare cache,
    reinstallare la PWA o cancellare Safari. Nessuna perdita della modalità
    offline.

## [1.2.0] — 2026-08-18

Feature release. Nuova sezione **Anomalia Sismica** (`/anomaly`) e correzione
strutturale definitiva della bottom navigation mobile. Zero nuove dipendenze,
zero costi: la funzione usa esclusivamente dati pubblici e gratuiti USGS.

### Added

- **Anomalia Sismica** (`src/pages/SeismicAnomaly.tsx`): risponde
  quantitativamente alla domanda «l'attività sismica attuale è statisticamente
  diversa dalla storia recente?». Confronta la sismicità osservata (query live
  USGS FDSN) con una baseline storica 2006–2025, senza mai forzare conclusioni
  né prevedere terremoti. Quattro esiti: nella norma / superiore alla media /
  statisticamente insolito / dati insufficienti.
- **Baseline storica riproducibile** (`scripts/generateSeismicBaseline.mjs` →
  `public/data/seismic-baseline.json`, ~10 KB): conteggi annuali, energia e
  distribuzioni di finestre mobili (30/60/90 giorni) per soglie M≥5.5/6.0/7.0,
  derivate solo da USGS. 9827 eventi M≥5.5 aggregati. Rigenerabile con
  `npm run baseline`. Nessun declustering: catalogo integro, con nota aftershock.
- **Libreria statistica** (`src/lib/seismicStats.ts`, `seismicAnalysis.ts`):
  media, mediana, deviazione standard di popolazione, percentile empirico
  (mid-rank), z-score accessorio, energia Gutenberg–Richter
  (E = 10^(1.5·M+4.8) J), classificazione dello scostamento e diagnostica
  (non distruttiva) delle sequenze di aftershock.
- **Grafici SVG nativi** (`src/pages/anomaly/AnomalyCharts.tsx`): attuale vs
  storico, andamento annuale, energia sismica, distribuzione per classe di
  magnitudo. Nessuna libreria di charting.
- **Pannelli educativi** «Come leggere questi dati» e «Metodo», più disclaimer
  specifico di non-previsione. Contenuti IT/EN completi (chiave `anomaly.*`).
- Nuova voce di navigazione **Anomalia** (header desktop + bottom nav mobile).

### Fixed

- **Bottom navigation mobile**: rimosso `transform: translateZ(0)` dal `body`
  in `index.css`, che creava un containing block per gli elementi
  `position: fixed` e faceva attraversare la barra al centro della viewport
  durante lo scroll. La barra ora è realmente ancorata al fondo della viewport,
  con `env(safe-area-inset-*)` su tutti i lati e unità viewport moderne
  (`100dvh`) per l'altezza a schermo pieno. Padding contenuti safe-area aware
  (`.pb-safe-nav`). Target touch ≥ 44 px, nessuna regressione desktop.

### Notes

- Vulnerabilità dipendenze invariate rispetto alla bonifica precedente (le
  residue richiedono migrazioni major deliberatamente rimandate: React Router 7,
  Vite 8, Vitest 4, vite-plugin-pwa 1).

## [1.1.0] — 2026-05-10

Feature release. La pagina `/education` smette di essere un placeholder e
diventa l'hub divulgativo dell'app — cinque sezioni navigabili, ~5000 parole
di contenuti scritti nella voce del blog «La Terra, addosso», tradotte in
inglese mantenendo registro e metafore. Pipeline verde (lint + 355 test, +9
nuovi smoke).

### Added

- **Pagina Educa completa** (`src/pages/Education.tsx`): cinque sezioni
  hash-anchored (`#layers`, `#glossary`, `#tutorials`, `#sources`,
  `#extra`) con sticky sidebar verticale su desktop e tab orizzontali
  scrollabili su mobile/tablet. Lazy-loaded come chunk separato
  (`Education-*.js` ≈ 16 kB / 4 kB gzip).
- **Layer dell'app**: nove schede divulgative — Terremoti USGS, Satelliti
  CelesTrak, ISS Live, Aerei OpenSky, Incendi NASA FIRMS, Eventi naturali
  EONET, Mappe NASA GIBS, Radar precipitazioni RainViewer, Meteo
  Open-Meteo. Ognuna con quattro blocchi: cosa è, da dove viene, come si
  interpreta, limiti. Componente riusabile `LayerEducationCard.tsx`.
- **Glossario**: ~25 termini espandibili con search case-insensitive,
  ordinamento alfabetico, link Wikipedia opzionale. Termini coperti:
  Apogeo/Perigeo, AOD, Bolide, Effemeride, Eccentricità, FRP, GNSS,
  LEO/MEO/GEO/HEO, Hotspot, Inclinazione, Magnitudine apparente / scala
  Richter, NORAD CAT ID, profondità ipocentrale, SGP4, Terminator, TLE,
  Codici WMO, WMTS / WMS, ADS-B, Epoch, Periodo orbitale, Tsunami.
  Componente `GlossaryItem.tsx` con accordion + aria-expanded.
- **Tutorial**: quattro mini-guide pratiche con stepper numerato e
  screenshot column con onError fallback. Tutorial: trovare la ISS,
  capire un terremoto, identificare un satellite, vedere arrivare un
  temporale. Componente `TutorialCard.tsx`. Cartella
  `public/screenshots/edu/` come placeholder per gli asset PNG (drop-in,
  niente rebuild necessario).
- **Sorgenti dati**: 11 provider con licenza, frequenza di aggiornamento,
  citation accademica espandibile (NASA Worldview/GIBS, EONET, FIRMS,
  Visible Earth, USGS Earthquake, NOAA GOES, CelesTrak, OpenSky,
  Open-Meteo, RainViewer, wheretheiss.at). Componente
  `DataSourceCard.tsx`.
- **Extra**: card Radar Mode tributo spostata qui dalla vecchia
  Education legacy, con riga di contesto sul perché esiste.
- **i18n IT/EN completa** per tutti i contenuti educativi: ~5000 parole
  per lingua sotto `education.*`. La voce traduce le metafore concrete
  del blog «La Terra, addosso» (NORAD 16882, antenne da venti euro,
  zio col telescopio, in pigiama in cortile) preservandone tono e
  ritmo anche in inglese.

### Changed

- `/education` non è più un placeholder. La vecchia card "Radar Mode
  tributo" linkata direttamente sulla Education page è stata spostata
  nella nuova sezione Extra con un paragrafo di motivazione.

### Tests

- 9 nuovi smoke test in `src/pages/education/Education.test.tsx`:
  presenza delle 5 sezioni, 9 LayerCard, 11 DataSourceCard; glossary
  search filtra correttamente; messaggio no-results su query
  inesistente; tutti e 4 i blocchi educativi presenti in
  `LayerEducationCard`; toggle aria-expanded di `GlossaryItem`;
  step switching con aria-expanded coerente in `TutorialCard`;
  citation `DataSourceCard` nascosta di default e svelata al click.
- Suite passata da 346 → 355 test. Lint pulito.

---

## [1.0.2] — 2026-05-04

Hotfix UX: ripristina la parità di controlli fra vista 2D e vista 3D. Nessuna
feature nuova. Pipeline verde (lint + 346 test, +3 nuovi smoke).

### Fixed

- **Globe3D**: il pannello Layer ora è visibile anche in vista 3D
  (regressione introdotta in Fase 3). Causa root: `react-globe.gl` (via
  `three-render-objects`) usa di default `window.innerWidth` /
  `window.innerHeight` come dimensioni del canvas. Senza `width`/`height`
  espliciti, il canvas (~1920×1080) gonfiava la min-content della grid
  column `1fr` della Home, spingendo la colonna `LayerPanel` (320px) fuori
  viewport. Il fix passa dimensioni reali al `<Globe>` via `ResizeObserver`
  e indurisce la grid con `minmax(0,1fr)` + `min-w-0` sull'item.
- **Globe3D**: lo stato dei layer attivi è preservato quando si commuta fra
  Mappa 2D e Globo 3D (già garantito da `layersStore` con Zustand persist,
  ora coperto da test).

### Tests

- 3 nuovi smoke test in `src/pages/Home.layerPanel.test.tsx`:
  - LayersPanel presente nel DOM con `viewMode: '2d'`
  - LayersPanel presente nel DOM con `viewMode: '3d'` (era questo il caso
    che mancava)
  - Toggle di un layer in 2D resta attivo dopo switch a 3D (persistenza
    cross-view via store)

---

## [1.0.1] — 2026-05-04

Patch release: easter egg "Radar Mode" attivato, manutenzione CI e UX
mobile. Nessuna feature pesante e nessun refactoring strutturale —
tutta la pipeline lint + test + build resta verde (343 test).

### Added

- **Radar Mode tributo (Phase 5 strict optional)** — `src/pages/RadarMode.tsx`
  attiva la rotta `/radar-mode`. PPI verde fosforo con sweep rotante
  (10 s/giro), centrato su geolocalizzazione opt-in o centro mappa
  corrente. Plot in real-time di:
  - terremoti USGS (raggio = magnitudo)
  - satelliti CelesTrak gruppi `stations` + `visual` propagati SGP4 al frame
  - aerei OpenSky (toggle opt-in per non saturare il rate-limit)
- Range selezionabile 100 / 500 / 1000 / 5000 km, ring concentriche
  con scala km, lance cardinali N/E/S/W
- Audio "ping" opzionale (off di default) — WebAudio API, beep sinusoidale
  880 Hz con cooldown 200 ms anti-cacofonia, triggera quando lo sweep
  attraversa il bearing del target
- `prefers-reduced-motion`: sweep statico + audio disabilitato in automatico
- Disclaimer dedicato "Visualizzazione tributo. Non sostituisce sistemi
  reali di sismologia, navigazione aerea o difesa planetaria."
- Link Radar Mode in Footer, Header desktop, BottomNav mobile (4-col),
  card promo nella pagina Education
- `src/lib/radarPolar.ts` — proiezione lat/lon → polare (range/bearing),
  `polarToCanvas`, `isSwept` con gestione wrap, `filterInRange`,
  `RADAR_RANGES`. Coperto da 20 nuovi test in `radarPolar.test.ts`

### Fixed

- **CI Node.js 22**: `actions/setup-node@v4` con `node-version: '22'` per
  silenziare i warning di deprecation di GitHub Actions su Node 20
- **Touch target ≥ 44 × 44 px** (Apple HIG): regola `@media (pointer: coarse)`
  in `index.css` che porta le label-row del pannello layer a `min-height:
44px`, allarga lo slider opacità (track 32 px, thumb 22 × 22) e i
  checkbox a 18 × 18 — solo su touch, desktop resta compatto
- **Overflow orizzontale safety net**: `html, body { max-width: 100vw;
overflow-x: clip; }` per evitare scrolling laterale su iPhone SE
  (375 px) in caso di overflow imprevisti

### Security / Operations

- **Rotazione MAP_KEY FIRMS personale**: la key precedentemente esposta
  in chat va rigenerata individualmente. README EN/IT include nuova
  sezione "Local setup — FIRMS map key" con i passi per il rilascio
  gratuito su <https://firms.modaps.eosdis.nasa.gov/api/map_key/>,
  raccomandazione esplicita di non committare la propria key, e
  conferma che il deploy in produzione su GitHub Pages **non** include
  alcuna key (frontend statico, ognuno usa la sua). `.env.example`
  aggiornato con commento esteso. Il fallback automatico a
  `GibsFiresOverlay` quando `VITE_FIRMS_MAP_KEY` è vuota era già in
  place da v1.0.0 e resta invariato

### i18n

- Nuova sezione `radarMode.{intro, rangeLabel, rangeKm, centerLabel,
centerGps, centerMap, useMyLocation, useMapCenter, audioToggle,
audioOn, audioOff, showAircraft, aircraftHint, reducedMotionNotice,
legendQuakes/Satellites/Aircraft/Center, stats, tributeBadge,
disclaimer, loading, noLocation}` in IT e EN. Il placeholder
  precedente `radarMode.placeholder` è stato sostituito dalla feature
  reale e rimosso (test `i18n.test.ts` aggiornato di conseguenza)

### Bundle

- Chunk `RadarMode-*.js`: 11.20 KB / **3.85 KB gzip** (lazy, caricato
  solo navigando alla rotta)
- Nessun impatto sul bundle Home / Globe3D

### Tests

- **343 test verdi** (era 311) — +20 in `radarPolar.test.ts` (toPolar,
  polarToCanvas su tutti i quadranti, isSwept con gestione wrap,
  filterInRange con coordinate non finite, RADAR_RANGES sanity), +12
  da espansione `i18n.test.ts` sulle nuove chiavi `radarMode.*`

---

## [1.0.0] — 2026-05-04

### Added

#### Phase 0 — Bootstrap (PR #1, #2)

- Vite + React 18 + TypeScript scaffold, base path `/EarthRadar/`
- TailwindCSS dark-first with cyan #5cf0ff / magenta #ff5cd0 accents,
  glassmorphism, mobile-first
- React Router with Home / Education / About / RadarMode routes
- Zustand stores (`layersStore`, `settingsStore`) with versioned persist
- i18n IT/EN with browser auto-detect, `<html lang>` sync
- PWA via vite-plugin-pwa (Workbox), `manifest.json`, install prompt
- DisclaimerBanner, Header, Footer, BottomNav (mobile), OnlineBadge

#### Phase 1 — Map2D + USGS earthquakes (PR #2)

- Leaflet 2D map with NASA GIBS base tiles
- USGS GeoJSON real-time feed (`all_day`), severity-color markers
- `apiCache` (idb-keyval) wrapper with TTL + offline fallback files
- Day/night terminator overlay, solar position client-side

#### Phase 2.1 — Satellites (PR #3)

- CelesTrak TLE fetch with group selector (Stations, Starlink, Visual,
  GPS, Galileo, GLONASS, Iridium-NEXT, OneWeb)
- True SGP4 propagation via `satellite.js`, no fake `INCLINATION`/
  `RA_OF_ASC_NODE` mapping (anti-pattern from the legacy project)
- `SatelliteDetailPanel` with orbital elements, live position, deep
  link to CubeSat Constellation

#### Phase 2.2 — Aircraft OpenSky (PR #4)

- ADS-B live states with poll 30 s and rate-limit cooldown badge
- Heading vectors and on-ground filter
- `AircraftDetailPanel` with Flightradar24 deep link

#### Phase 2.3 — Weather + RainViewer radar (PR #5)

- Open-Meteo current + 8-cell directional grid
- RainViewer precipitation tiles with playback controls
- WMO weather code → emoji + severity color mapping

#### Phase 2.4 — NASA EONET (PR #7)

- Multi-geometry events (Point + Polygon + tracks for hurricanes /
  icebergs)
- Track velocity sparkline, category filter, status `open|all`
- `EonetDetailPanel` with NASA source link

#### Phase 2.5 — FIRMS + GIBS Active Fires (PR #9)

- NASA FIRMS NRT hotspots (VIIRS_SNPP, NOAA-20, MODIS) with optional
  `VITE_FIRMS_MAP_KEY`
- GIBS Active Fires fallback overlay when no key is configured
- `FireDetailPanel` with FRP severity, BBOX-aware fetching

#### Phase 2.6 — ISS live + pass predictor (PR #8)

- `wheretheiss.at` live position (poll 10 s) + 1 Hz SGP4 smoothing
- Pass predictor with ENU geometry + sun altitude + ISS sunlit check
  - apparent magnitude estimate
- ICS calendar export (RFC 5545) for the next 5 visible passes
- `IssPanel` with ground-track toggle and CubeSat deep link

#### Phase 2.7 — GIBS overlays effective rendering (PR #10)

- `gibsLayers` registry with `isRealTime` / `staticDate` flags
- Temperature AIRS, aerosol AOD, snow MODIS, sea ice
- Bonus fix: i18n `radar.*` namespace was being shadowed by Radar Mode
  tribute block; added regression guard with raw-text duplicate-key
  detection

#### Phase 2.8 — Lightning MVP (PR #11)

- Static GIBS layer (LIS Mean Flash Rate climatology) — GLM not in
  GIBS catalog, picked LIS as semantically correct fallback
- `LightningDetailPanel` placeholder with v1.1 Blitzortung roadmap

#### Phase 3 — 3D Globe (PR #12)

- `react-globe.gl` + `three` + `globe.gl` lazy chunk (523 KB gzip,
  excluded from PWA precache)
- All data layers reused 1:1 from 2D (same hooks, same fetch cache)
- Adaptive textures via `textureLoader.ts`, perf fallback hook
- Antisolar polygon overlay for day/night
- `Globe3D-*.js` chunk excluded from precache via `globIgnores`

#### Phase 3 hotfix — frame-ticker + CORS textures (PR #13)

- Structural fix for CJS/UMD interop in the 3D dep chain: `frame-ticker`,
  `prop-types`, `react-is`, `simplesignal` forced into
  `optimizeDeps.include`
- `esbuildOptions.mainFields: ['module', 'main']` locked explicitly
- NASA Blue/Black Marble textures hosted locally (518 KB total) to
  bypass CORS on `eoimages.gsfc.nasa.gov`
- 4 sentinel-per-package regression tests + 2 file-existence tests

#### Phase 4 — Polish & deploy (PR #14)

- **Bidirectional deep links** (`src/lib/deepLinkBuilder.ts`):
  `eventToMeteorWatchUrl`, `mapStateToShareUrl`, `parseIncomingShareUrl`
  with strict validation (lat/lon range, zoom 1-18, layer whitelist)
- `useApplyIncomingDeepLink` hook applies the parsed link at boot and
  cleans the query string via `history.replaceState`
- **Web Share API** + clipboard fallback (`src/lib/clipboard.ts`):
  `tryNativeShare` → `copyToClipboard` (clipboard API → execCommand)
- Reusable `<ShareButton>` integrated in Satellite, Aircraft, Weather,
  EONET, Fire, ISS panels + a global one in Home header
- **Notifications opt-in** (`src/lib/notificationsLogic.ts` +
  `src/hooks/useNotifications.ts`): triggers for M ≥ 5 quakes within
  1000 km and visible ISS passes within 30 min, 30-min cooldown per
  category in localStorage. Split into `useNotificationsControls`
  (light, in Header) and `useNotificationsRunner` (full poll, in Home)
- **A11y polish**: ARIA region labels on `Map2D` + `Globe3D`,
  `motion-reduce` on pulse animations, Globe3D `animateIn` respects
  `prefers-reduced-motion`. Skip-link, focus-visible, reduced-motion
  CSS already present from Phase 0
- `.github/workflows/deploy.yml` — push to `main` runs `npm ci && lint
&& test && build` then deploys to GitHub Pages with CNAME

### Architecture

- 12 services in `src/services/` (one per data source), each with
  `fetch / subscribe / getFallback` + idb-keyval cache
- 13 dedicated chunks for lazy-imported components (one per layer +
  Globe3D)
- Workbox runtime caching for 12+ origins with per-API strategies
  (`StaleWhileRevalidate` for slow-changing, `NetworkFirst` with 4 s
  timeout for live, `CacheFirst` for tiles/textures)
- `react/react-dom` + `three` deduped via `resolve.dedupe` + forced
  pre-bundle in `optimizeDeps.include` (Phase 0 hotfix #6)

### Performance

- Home initial JS: **61 KB gzip**
- Globe3D lazy chunk: **523 KB gzip** (mai eager, on-demand al toggle)
- PWA precache: **800 KB** (texture + Globe3D escluse di proposito)
- Build time: ~2.5 s on cold cache
- 8 K textures rejected to keep the repo lean — 2 K equirectangular
  is enough for spherical rendering up to L1

### Tests

**285+ test verdi** through Vitest (4.x):

- Pure logic: `quakeFormatters`, `wmoCodes`, `geo`, `apiCache`,
  `dayNightTerminator`, `sgp4Lite`, `passPredictor`, `icsExporter`,
  `gibsLayers`, `eonetCategories`, `firmsApi`, `notificationsLogic`,
  `clipboard`, `deepLinkBuilder`, `buildShareUrl`, `textureLoader`,
  `fpsMonitor`
- Stores: `layersStore`, `settingsStore`
- Hooks: `useApplyIncomingDeepLink`, `useNotificationsControls`
- Components: `Home` smoke, `Layout` a11y baseline, `Globe3D` import
  smoke + sentinel
- Sentinel guards:
  - i18n duplicate top-level namespace detection (anti regression
    da Fase 2.7)
  - CJS/UMD interop watchdog (anti regression da Fase 3 hotfix)
  - CORS regression guard (anti regression da Fase 3 hotfix)

[1.0.1]: https://github.com/pezzaliapp/EarthRadar/releases/tag/v1.0.1
[1.0.0]: https://github.com/pezzaliapp/EarthRadar/releases/tag/v1.0.0
