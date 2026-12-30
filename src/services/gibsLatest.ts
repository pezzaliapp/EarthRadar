import { cachedFetchTraced } from '@/lib/apiCache';
import { gibsTimeFor, gibsTileUrlAt, type GibsLayer } from './gibsLayers';

/**
 * Ultima immagine davvero pubblicata per i layer GIBS in tempo reale.
 *
 * GOES GeoColor esce con un ritardo variabile (visto: 40–50 min) e con dei
 * buchi: calcolare l'orario "a occhio" porta a tile 404 e mappa vuota. GIBS
 * elenca gli orari disponibili (WMTS DescribeDomains, senza chiave):
 *   …/1.0.0/<layer>/default/<matrixSet>/all/<inizio>--<fine>.xml
 *
 * Se l'elenco non è raggiungibile: ultimo orario noto (cache) oppure stima
 * prudente di `gibsTimeFor`.
 */

const TTL_MS = 5 * 60 * 1000;
const TIMEOUT_MS = 8000;
const WINDOW_MS = 24 * 60 * 60 * 1000;
/** Quanti orari leggere: il più recente si scarta, gli altri si provano in ordine. */
const MAX_CANDIDATES = 4;

/** ISO senza millisecondi, come richiesto da GIBS. */
function iso(ms: number): string {
  return new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/**
 * Orari più recenti (dal più nuovo) in una risposta DescribeDomains. Il campo
 * è una lista di istanti o intervalli `inizio/fine/PT10M`; la mezzanotte può
 * comparire come sola data.
 */
export function parseGibsTimes(xml: string, max = MAX_CANDIDATES): string[] {
  const domain = /<Domain>([^<]*)<\/Domain>/.exec(xml)?.[1] ?? '';
  const times = new Set<number>();
  for (const part of domain.split(',')) {
    const [startRaw, endRaw = startRaw, period = ''] = part.trim().split('/');
    const start = Date.parse(startRaw);
    const end = Date.parse(endRaw);
    if (!Number.isFinite(start) || !Number.isFinite(end)) continue;
    const stepMs = Number(/^PT(\d+)M$/.exec(period)?.[1] ?? 0) * 60_000;
    for (let i = 0, t = end; i < max && t >= start; i++, t -= stepMs) {
      times.add(t);
      if (stepMs === 0) break;
    }
  }
  return [...times]
    .sort((a, b) => b - a)
    .slice(0, max)
    .map(iso);
}

/** URL dell'elenco orari. La fine è arrotondata: l'URL cambia (e supera le cache) a ogni passo. */
export function gibsTimesUrl(layer: GibsLayer, now: Date): string {
  const stepMs = (layer.realTimeStepMin ?? 10) * 60_000;
  const end = Math.floor(now.getTime() / stepMs) * stepMs;
  const [, base, name] = /^(.*\/best)\/([^/]+)\//.exec(layer.url) ?? [];
  return `${base}/1.0.0/${name}/default/${layer.matrixSet}/all/${iso(end - WINDOW_MS)}--${iso(end)}.xml`;
}

/**
 * Cerca l'ultima immagine completa. La più recente in elenco si scarta: GIBS la
 * elenca mentre sta ancora caricando i tile (visto: 27 su 35), e provarne uno
 * non basta ad accorgersene. Lancia un errore se non ne trova.
 */
export async function findLatestGibsTime(layer: GibsLayer, now: Date = new Date()): Promise<string> {
  const res = await fetch(gibsTimesUrl(layer, now), { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`GIBS orari HTTP ${res.status}`);
  for (const time of parseGibsTimes(await res.text()).slice(1)) {
    const probe = gibsTileUrlAt(layer, time).replace(/\{[zyx]\}/g, '0');
    const tile = await fetch(probe, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (tile.ok) return time;
  }
  throw new Error('GIBS: nessuna immagine recente');
}

/** Orario da usare nei tile: mai un errore, al peggio la stima di `gibsTimeFor`. */
export async function latestGibsTime(layer: GibsLayer): Promise<string> {
  const { value } = await cachedFetchTraced<string>({
    key: `earthradar:gibs:latest:${layer.id}`,
    ttlMs: TTL_MS,
    fetcher: () => findLatestGibsTime(layer),
    fallback: () => gibsTimeFor(layer),
  });
  return value;
}
