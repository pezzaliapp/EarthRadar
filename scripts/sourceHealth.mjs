// @ts-check
/**
 * sourceHealth.mjs — controlla che le fonti dei dati rispondano e siano fresche.
 *
 *   npm run sources              riepilogo a terminale
 *   npm run sources -- --issue   in più apre/aggiorna/chiude la issue (solo CI)
 *
 * URL e parser sono quelli dell'app (src/services), caricati con Vite: se
 * cambia un layer, il controllo lo segue da solo.
 *
 * Quote: meno di 200 richieste al giorno a fonti pubbliche senza chiave.
 * Del gateway aerei si legge SOLO /v1/health, che non interroga FlyItalyADSB
 * né il Durable Object. Mai aggiungere qui /v1/aircraft.
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { createServer } from 'vite';
import { camStatus, celestrakUnreachable, decideIssue, freshness, renderReport, sample, tileStatus } from './sourceHealthCore.mjs';

/** @typedef {import('./sourceHealthCore.mjs').Result} Result */
/** @typedef {Pick<Result, 'status' | 'detail'>} Outcome */

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const LABEL = 'stato-fonti';
const TITLE = 'Alcune fonti dei dati non funzionano';
const now = new Date();

/** Fetch con timeout e tentativi: un intoppo momentaneo non è un guasto.
 * Un 4xx è una risposta definitiva e non si ritenta (salvo 408/429).
 * @param {string} url @param {number} [attempts] */
async function get(url, attempts = 3) {
  for (let i = 1; ; i++) {
    /** @type {string} */
    let problem;
    let retry = true;
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(20_000),
        headers: { 'User-Agent': 'source-health-check/1.0' },
      });
      if (res.ok) return res;
      problem = `HTTP ${res.status}`;
      retry = res.status >= 500 || res.status === 429 || res.status === 408;
      await res.body?.cancel();
    } catch (err) {
      problem = err instanceof Error && err.name === 'TimeoutError' ? 'nessuna risposta' : 'connessione fallita';
    }
    if (!retry || i >= attempts) throw new Error(problem);
    await new Promise((r) => setTimeout(r, i * 4000));
  }
}

/** @param {string} url */
const getJson = async (url) => (await get(url)).json();

/** Errore del download di un'immagine, o null se è valida.
 * @param {string} url @param {number} [attempts] */
async function imageError(url, attempts) {
  try {
    const res = await get(url, attempts);
    const type = res.headers.get('content-type') ?? '';
    await res.body?.cancel();
    return type.startsWith('image/') ? null : 'risposta non valida';
  } catch (err) {
    return err instanceof Error ? err.message : String(err);
  }
}

/** @param {string} template @param {number[]} zyx */
const tile = (template, [z, y, x]) =>
  template.replace('{z}', `${z}`).replace('{y}', `${y}`).replace('{x}', `${x}`).replace('{s}', 'a');

/** @param {import('vite').ViteDevServer} vite */
async function buildChecks(vite) {
  /** @param {string} name */
  const service = (name) => vite.ssrLoadModule(`/src/services/${name}.ts`);
  const [gibs, gibsLatest, lightning, usgs, celestrak, eonet, meteo, rain, iss, camCatalog, camSources, sgp4] =
    await Promise.all([
      service('gibsLayers'),
      service('gibsLatest'),
      service('lightningGibs'),
      service('usgsQuakesApi'),
      service('celestrakApi'),
      service('eonetApi'),
      service('openMeteoApi'),
      service('rainviewerApi'),
      service('issApi'),
      service('camCatalog'),
      service('camSources'),
      vite.ssrLoadModule('/src/lib/sgp4Lite.ts'),
    ]);

  /** @type {Array<{ id: string, name: string, run: () => Promise<Outcome> }>} */
  const checks = [
    {
      id: 'site',
      name: 'Sito pubblico',
      run: async () => {
        const html = await (await get('https://www.alessandropezzali.it/EarthRadar/')).text();
        return html.includes('id="root"')
          ? { status: 'ok', detail: 'pagina disponibile' }
          : { status: 'fail', detail: 'pagina inattesa' };
      },
    },
    {
      id: 'usgs',
      name: 'Terremoti USGS',
      run: async () => {
        const json = await getJson('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson');
        if (usgs.parseUsgsFeatureCollection(json).length === 0) return { status: 'fail', detail: 'nessun evento leggibile' };
        return freshness(Number(json.metadata?.generated), 2 * HOUR, now.getTime());
      },
    },
    {
      id: 'usgs-catalog',
      name: 'Catalogo USGS (Anomalia Sismica)',
      run: async () => {
        const start = new Date(now.getTime() - 90 * DAY).toISOString().slice(0, 10);
        const json = await getJson(
          `https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&starttime=${start}&minmagnitude=5.5`,
        );
        const n = usgs.parseUsgsFeatureCollection(json).length;
        return n > 0
          ? { status: 'ok', detail: `${n} eventi in 90 giorni` }
          : { status: 'fail', detail: 'nessun evento leggibile' };
      },
    },
    {
      id: 'celestrak',
      name: 'Satelliti CelesTrak',
      run: async () => {
        let json;
        try {
          json = await getJson('https://celestrak.org/NORAD/elements/gp.php?GROUP=stations&FORMAT=json');
        } catch (err) {
          return celestrakUnreachable(err instanceof Error ? err.message : String(err));
        }
        const total = Array.isArray(json) ? json.length : 0;
        if (total === 0) return { status: 'fail', detail: 'nessun satellite ricevuto' };
        const shown = celestrak
          .parseGpJsonArray(json, 'stations')
          .filter((/** @type {{ tle: unknown }} */ r) => sgp4.propagate(r.tle, now)).length;
        if (shown < total) return { status: 'fail', detail: `solo ${shown} satelliti su ${total} calcolabili` };
        const epochs = json.map((/** @type {{ EPOCH: string }} */ r) => Date.parse(`${r.EPOCH}Z`));
        return freshness(Math.max(...epochs), 3 * DAY, now.getTime());
      },
    },
    {
      id: 'iss',
      name: 'ISS live (wheretheiss.at)',
      run: async () => {
        const state = iss.parseWtiaResponse(await getJson('https://api.wheretheiss.at/v1/satellites/25544'));
        if (!state) return { status: 'fail', detail: 'risposta non leggibile' };
        return freshness(state.timestamp, 10 * MIN, Date.now());
      },
    },
    {
      id: 'openmeteo',
      name: 'Meteo Open-Meteo',
      run: async () => {
        const point = meteo.parseCurrentResponse(await getJson(meteo.buildCurrentUrl(44.7, 10.63)));
        return point && point.temperatureC !== null
          ? { status: 'ok', detail: 'dati correnti disponibili' }
          : { status: 'fail', detail: 'risposta senza dati' };
      },
    },
    {
      id: 'rainviewer',
      name: 'Radar pioggia RainViewer',
      run: async () => {
        const frames = rain.parseDiscovery(await getJson('https://api.rainviewer.com/public/weather-maps.json'));
        const last = frames.past.at(-1);
        if (!last) return { status: 'fail', detail: 'nessuna immagine radar' };
        const err = await imageError(tile(rain.buildTileUrl(frames.host, last), [3, 2, 4]));
        if (err) return { status: 'fail', detail: `immagine radar: ${err}` };
        return freshness(last.time * 1000, 2 * HOUR, now.getTime());
      },
    },
    {
      id: 'eonet',
      name: 'Eventi naturali EONET',
      run: async () => {
        const json = await getJson('https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=20');
        const n = eonet.parseEventsResponse(json).length;
        return n > 0
          ? { status: 'ok', detail: `${n} eventi letti` }
          : { status: 'fail', detail: 'nessun evento leggibile' };
      },
    },
    {
      id: 'osm',
      name: 'Mappa OpenStreetMap',
      run: async () => {
        const err = await imageError('https://tile.openstreetmap.org/3/4/2.png');
        return err ? { status: 'fail', detail: err } : { status: 'ok', detail: 'immagine disponibile' };
      },
    },
    {
      id: 'aircraft-gateway',
      name: 'Gateway aerei (solo stato)',
      run: async () => {
        const health = await getJson('https://aircraft.alessandropezzali.it/v1/health');
        return health.ok === true
          ? { status: 'ok', detail: `in servizio (${health.version})` }
          : { status: 'fail', detail: 'stato non valido' };
      },
    },
    {
      id: 'lightning',
      name: 'NASA GIBS — Fulmini (climatologia)',
      run: async () => {
        const err = await imageError(tile(lightning.lightningTileUrl(), [2, 1, 1]));
        return err ? { status: 'fail', detail: err } : { status: 'ok', detail: 'immagine disponibile' };
      },
    },
  ];

  for (const layer of gibs.GIBS_LAYERS) {
    /** @param {Date} at */
    const error = (at) => {
      const url = gibs.gibsTileUrl(layer, at).replace('{bbox}', gibs.tileBbox({ z: 2, y: 1, x: 1 }));
      return imageError(tile(url, [2, 1, 1]));
    };
    checks.push({
      id: layer.id,
      name: `NASA GIBS — ${layer.name.it}`,
      run: async () => {
        if (layer.isRealTime) {
          return freshness(Date.parse(await gibsLatest.findLatestGibsTime(layer, now)), 3 * HOUR, now.getTime());
        }
        const current = await error(now);
        return tileStatus(current, current && (await error(new Date(now.getTime() - DAY))));
      },
    });
  }

  const catalog = camCatalog.parseCamCatalog(JSON.parse(readFileSync('public/cam/cams-v2.json', 'utf8')));
  /** @param {any} cam */
  const camError = async (cam) => {
    if (cam.type === 'snap') return imageError(camSources.camImageUrl(cam.source, cam.id, cam.poster), 2);
    try {
      // Solo il manifest (testo), mai i segmenti video.
      const res = await get(camSources.camStreamUrl(cam.source, cam.stream), 2);
      return (await res.text()).startsWith('#EXTM3U') ? null : 'stream spento';
    } catch (err) {
      return err instanceof Error ? err.message : String(err);
    }
  };
  for (const id of camSources.CAM_SOURCE_IDS) {
    const cams = sample(
      catalog.cams.filter((/** @type {{ source: string }} */ c) => c.source === id),
      30,
    );
    checks.push({
      id: `cam-${id}`,
      name: `Webcam — ${camSources.CAM_SOURCES[id].label}`,
      run: async () => {
        /** @type {Array<string | null>} */
        const errors = [];
        // 6 richieste alla volta per fonte.
        for (let i = 0; i < cams.length; i += 6) {
          errors.push(...(await Promise.all(cams.slice(i, i + 6).map(camError))));
        }
        return camStatus(errors);
      },
    });
  }
  return checks;
}

/** @param {string[]} args @param {string} [input] */
const gh = (args, input) => execFileSync('gh', args, { encoding: 'utf8', input });

/** @param {Result[]} results */
function syncIssue(results) {
  const open = JSON.parse(
    gh(['issue', 'list', '--label', LABEL, '--state', 'open', '--limit', '1', '--json', 'number,body']),
  );
  const action = decideIssue(open[0] ?? null, results, now.getTime());
  console.log(`\nSegnalazione: ${action.type}`);
  if (action.type === 'none') return;
  if (action.type === 'create') {
    gh(['label', 'create', LABEL, '--force', '--color', 'd73a4a', '--description', 'Controllo giornaliero delle fonti']);
    gh(['issue', 'create', '--title', TITLE, '--label', LABEL, '--body-file', '-'], action.body);
    return;
  }
  const n = String(action.number);
  // Prima il commento: se fallisce, il testo resta com'era e domani si riprova.
  if (action.comment) gh(['issue', 'comment', n, '--body-file', '-'], action.comment);
  gh(['issue', 'edit', n, '--body-file', '-'], action.body);
  if (action.type === 'close') gh(['issue', 'close', n]);
}

const vite = await createServer({
  appType: 'custom',
  logLevel: 'error',
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
});
/** @type {Result[]} */
let results;
try {
  const checks = await buildChecks(vite);
  results = await Promise.all(
    checks.map(async ({ id, name, run }) => {
      try {
        return { id, name, ...(await run()) };
      } catch (err) {
        /** @type {Result} */
        const failed = { id, name, status: 'fail', detail: err instanceof Error ? err.message : String(err) };
        return failed;
      }
    }),
  );
} finally {
  await vite.close();
}

const report = renderReport(results, now.getTime());
console.log(report);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${report}\n`);
// Una fonte guasta non fa fallire il workflow: la segnala la issue. Il job
// fallisce solo se si rompe il controllo stesso.
if (process.argv.includes('--issue')) syncIssue(results);
