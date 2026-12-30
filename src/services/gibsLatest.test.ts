import { afterEach, describe, expect, it, vi } from 'vitest';
import { findLatestGibsTime, gibsTimesUrl, latestGibsTime, parseGibsTimes } from './gibsLatest';
import { GIBS_BY_ID, gibsTimeFor } from './gibsLayers';

const GOES = GIBS_BY_ID.gibs_clouds_geocolor;
const NOW = new Date('2026-12-30T17:57:46Z');
const xml = (domain: string) =>
  `<Domains><DimensionDomain><ows:Identifier>time</ows:Identifier><Domain>${domain}</Domain><Size>2</Size></DimensionDomain></Domains>`;
// Risposta reale del 2026-12-30: buco alle 17:00.
const REAL = xml(
  '2026-12-30T15:00:00Z/2026-12-30T16:50:00Z/PT10M,2026-12-30T17:10:00Z/2026-12-30T17:10:00Z/PT10M',
);

/** Finto GIBS: elenco + tile disponibili solo per gli orari indicati. */
function mockGibs(list: string, available: string[]) {
  const fetchMock = vi.fn(async (input: string) => {
    if (input.endsWith('.xml')) return new Response(list);
    return new Response(null, { status: available.some((t) => input.includes(t)) ? 200 : 404 });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe('parseGibsTimes', () => {
  it('ordina dal più recente e salta i buchi', () => {
    expect(parseGibsTimes(REAL)).toEqual([
      '2026-12-30T17:10:00Z',
      '2026-12-30T16:50:00Z',
      '2026-12-30T16:40:00Z',
      '2026-12-30T16:30:00Z',
    ]);
  });

  it('accetta la mezzanotte come sola data e istanti singoli', () => {
    expect(parseGibsTimes(xml('2026-12-25/2026-12-25T00:10:00Z/PT10M'))).toEqual([
      '2026-12-25T00:10:00Z',
      '2026-12-25T00:00:00Z',
    ]);
    expect(parseGibsTimes(xml('2026-12-25T01:00:00Z'))).toEqual(['2026-12-25T01:00:00Z']);
  });

  it('risposta vuota o illeggibile → nessun orario', () => {
    expect(parseGibsTimes(xml(''))).toEqual([]);
    expect(parseGibsTimes('<html>errore</html>')).toEqual([]);
  });
});

describe('gibsTimesUrl', () => {
  it('chiede le ultime 24 ore, arrotondate al passo del layer', () => {
    expect(gibsTimesUrl(GOES, NOW)).toBe(
      'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/1.0.0/GOES-East_ABI_GeoColor/default/GoogleMapsCompatible_Level7/all/2026-12-29T17:50:00Z--2026-12-30T17:50:00Z.xml',
    );
  });
});

describe('ultima immagine disponibile', () => {
  it('scarta la più recente in elenco, che può essere incompleta', async () => {
    mockGibs(REAL, ['2026-12-30T17:10:00Z', '2026-12-30T16:50:00Z']);
    expect(await findLatestGibsTime(GOES, NOW)).toBe('2026-12-30T16:50:00Z');
  });

  it('ripiega sulla precedente se i tile non sono ancora usciti', async () => {
    mockGibs(REAL, ['2026-12-30T16:40:00Z']);
    expect(await findLatestGibsTime(GOES, NOW)).toBe('2026-12-30T16:40:00Z');
  });

  it('segnala un errore se nessuna immagine è scaricabile', async () => {
    mockGibs(REAL, []);
    await expect(findLatestGibsTime(GOES, NOW)).rejects.toThrow('nessuna immagine');
  });

  it('senza rete usa la stima prudente invece di fallire', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    expect(await latestGibsTime(GOES)).toBe(gibsTimeFor(GOES));
  });
});
