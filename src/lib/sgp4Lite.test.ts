import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  groundTrack,
  groundTrackSatrec,
  orbitalElements,
  parseGpRecord,
  parseTle,
  parseTleList,
  propagate,
  propagateSatrec,
  tleCatalogNumber,
  tleToSatrec,
} from './sgp4Lite';

// TLE ISS al 2026-04-25T12:00 UTC (epoch fissato, comodo per assert deterministici).
const ISS_TLE = {
  name: 'ISS (ZARYA)',
  line1: '1 25544U 98067A   26115.50000000  .00012345  00000-0  22678-3 0  9990',
  line2: '2 25544  51.6420 200.0000 0001234  10.0000 350.0000 15.50000000400000',
};

describe('parseTle', () => {
  it('parses a valid 3-line TLE', () => {
    const text = `${ISS_TLE.name}\n${ISS_TLE.line1}\n${ISS_TLE.line2}`;
    const out = parseTle(text);
    expect(out).toEqual(ISS_TLE);
  });

  it('returns null on too few lines', () => {
    expect(parseTle('only one line')).toBeNull();
    expect(parseTle('')).toBeNull();
  });

  it('rejects when line 1/2 prefixes are wrong', () => {
    expect(parseTle('NAME\nx not tle\ny not tle')).toBeNull();
  });

  it('parseTleList handles multiple records', () => {
    const text = `A\n${ISS_TLE.line1}\n${ISS_TLE.line2}\nB\n${ISS_TLE.line1}\n${ISS_TLE.line2}`;
    expect(parseTleList(text)).toHaveLength(2);
  });
});

describe('parseGpRecord', () => {
  it('roundtrips GP record with explicit TLE_LINE1/2', () => {
    const tle = parseGpRecord({
      OBJECT_NAME: 'ISS (ZARYA)',
      NORAD_CAT_ID: 25544,
      TLE_LINE1: ISS_TLE.line1,
      TLE_LINE2: ISS_TLE.line2,
    });
    expect(tle?.line1).toBe(ISS_TLE.line1);
    expect(tle?.line2).toBe(ISS_TLE.line2);
  });

  it('builds TLE from GP-JSON fields when TLE_LINE1/2 absent', () => {
    const tle = parseGpRecord({
      OBJECT_NAME: 'ISS (ZARYA)',
      OBJECT_ID: '1998-067A',
      EPOCH: '2026-04-25T12:00:00.000',
      MEAN_MOTION: 15.5,
      ECCENTRICITY: 0.0001234,
      INCLINATION: 51.642,
      RA_OF_ASC_NODE: 200.0,
      ARG_OF_PERICENTER: 10.0,
      MEAN_ANOMALY: 350.0,
      EPHEMERIS_TYPE: 0,
      CLASSIFICATION_TYPE: 'U',
      NORAD_CAT_ID: 25544,
      ELEMENT_SET_NO: 999,
      REV_AT_EPOCH: 40000,
      BSTAR: 0.00022678,
      MEAN_MOTION_DOT: 0.00012345,
      MEAN_MOTION_DDOT: 0,
    });
    expect(tle).not.toBeNull();
    expect(tle!.line1).toMatch(/^1 25544/);
    expect(tle!.line2).toMatch(/^2 25544/);
    // satellite.js deve accettare il TLE ricostruito
    const sat = tleToSatrec(tle!);
    expect(sat.error).toBe(0);
  });

  it('returns null when required fields missing', () => {
    expect(parseGpRecord({ OBJECT_NAME: 'X' })).toBeNull();
  });
});

describe('parseGpRecord — dati reali CelesTrak', () => {
  // La CI gira in UTC, dove l'errore di fuso sarebbe invisibile.
  beforeAll(() => void vi.stubEnv('TZ', 'Asia/Tokyo'));
  afterAll(() => void vi.unstubAllEnvs());

  // GP-JSON e TLE ufficiale dello stesso elset, scaricati il 2026-12-30.
  const ISS_GP = {
    OBJECT_NAME: 'ISS (ZARYA)',
    OBJECT_ID: '1998-067A',
    EPOCH: '2026-12-30T05:10:32.122848',
    MEAN_MOTION: 15.50060364,
    ECCENTRICITY: 0.00064275,
    INCLINATION: 51.6326,
    RA_OF_ASC_NODE: 49.8177,
    ARG_OF_PERICENTER: 183.1613,
    MEAN_ANOMALY: 176.9336,
    EPHEMERIS_TYPE: 0,
    CLASSIFICATION_TYPE: 'U',
    NORAD_CAT_ID: 25544,
    ELEMENT_SET_NO: 999,
    REV_AT_EPOCH: 60214,
    BSTAR: 0.00017179874,
    MEAN_MOTION_DOT: 9.385e-5,
    MEAN_MOTION_DDOT: 0,
  };
  const OFFICIAL = {
    name: 'ISS (ZARYA)',
    line1: '1 25544U 98067A   26364.21564957  .00009385  00000+0  17180-3 0  9994',
    line2: '2 25544  51.6326  49.8177 0006427 183.1613 176.9336 15.50060364602141',
  };

  it('epoch UTC e BSTAR coincidono con il TLE ufficiale', () => {
    const tle = parseGpRecord(ISS_GP)!;
    expect(tle.line1.slice(0, 18)).toBe(OFFICIAL.line1.slice(0, 18));
    // Date tronca ai millisecondi: l'ultima cifra dell'epoca può differire di 1 (< 1 ms).
    expect(Number(tle.line1.slice(18, 32))).toBeCloseTo(Number(OFFICIAL.line1.slice(18, 32)), 7);
    expect(tleToSatrec(tle).bstar).toBeCloseTo(tleToSatrec(OFFICIAL).bstar, 10);
    const at = new Date('2026-12-30T16:00:00Z');
    const a = propagate(tle, at)!;
    const b = propagate(OFFICIAL, at)!;
    expect(a.lat).toBeCloseTo(b.lat, 2);
    expect(a.lon).toBeCloseTo(b.lon, 2);
  });

  it.each([100057, 270001, 339999, 799500123])('propaga anche il catalogo %i', (id) => {
    const at = new Date('2026-12-30T16:00:00Z');
    const p = propagate(parseGpRecord({ ...ISS_GP, NORAD_CAT_ID: id })!, at);
    expect(p).not.toBeNull();
    expect(p!.lat).toBeCloseTo(propagate(OFFICIAL, at)!.lat, 2);
  });

  it('codifica Alpha-5 senza I e O', () => {
    expect(tleCatalogNumber(900)).toBe('00900');
    expect(tleCatalogNumber(99999)).toBe('99999');
    expect(tleCatalogNumber(100057)).toBe('A0057');
    expect(tleCatalogNumber(180000)).toBe('J0000');
    expect(tleCatalogNumber(339999)).toBe('Z9999');
  });
});

describe('propagate', () => {
  it('returns sane lat/lon/alt for ISS', () => {
    const p = propagate(ISS_TLE, new Date('2026-04-25T12:00:00Z'));
    expect(p).not.toBeNull();
    expect(Math.abs(p!.lat)).toBeLessThanOrEqual(90);
    expect(Math.abs(p!.lon)).toBeLessThanOrEqual(180);
    // ISS è in LEO ~ 380-430 km
    expect(p!.alt).toBeGreaterThan(300);
    expect(p!.alt).toBeLessThan(500);
    expect(p!.velocityKms).toBeGreaterThan(7);
    expect(p!.velocityKms).toBeLessThan(8);
  });

  it('matches propagateSatrec on the same input', () => {
    const date = new Date('2026-04-25T13:00:00Z');
    const sat = tleToSatrec(ISS_TLE);
    const a = propagate(ISS_TLE, date);
    const b = propagateSatrec(sat, date);
    expect(a).not.toBeNull();
    expect(b).not.toBeNull();
    expect(Math.abs(a!.lat - b!.lat)).toBeLessThan(1e-9);
    expect(Math.abs(a!.lon - b!.lon)).toBeLessThan(1e-9);
    expect(Math.abs(a!.alt - b!.alt)).toBeLessThan(1e-9);
  });

  it('produces points within ~10 km tolerance vs reference (sanity)', () => {
    // Sanity: due propagazioni a +1s di distanza distano ~7-8 km (velocità ISS)
    const t0 = new Date('2026-04-25T12:00:00Z');
    const t1 = new Date('2026-04-25T12:00:01Z');
    const sat = tleToSatrec(ISS_TLE);
    const p0 = propagateSatrec(sat, t0)!;
    const p1 = propagateSatrec(sat, t1)!;
    // Distanza approssimata in km via lat/lon (rough — non haversine, basta come sanity)
    const dLat = (p1.lat - p0.lat) * 111;
    const dLon = (p1.lon - p0.lon) * 111 * Math.cos((p0.lat * Math.PI) / 180);
    const dKm = Math.sqrt(dLat * dLat + dLon * dLon);
    expect(dKm).toBeGreaterThan(5);
    expect(dKm).toBeLessThan(10);
  });
});

describe('groundTrack', () => {
  it('groundTrackSatrec returns expected sample count for 90min/30s', () => {
    const sat = tleToSatrec(ISS_TLE);
    const samples = groundTrackSatrec(sat, new Date('2026-04-25T12:00:00Z'), 90, 30);
    // 90 min × 60 / 30 = 180 step + endpoint = 181 sample (a meno di SGP4 fail)
    expect(samples.length).toBeGreaterThan(170);
    expect(samples.length).toBeLessThanOrEqual(181);
    for (const s of samples) {
      expect(Math.abs(s.lat)).toBeLessThanOrEqual(90);
      expect(Math.abs(s.lon)).toBeLessThanOrEqual(180);
      expect(s.t).toBeGreaterThan(0);
    }
  });

  it('groundTrack legacy signature returns same first/last as Satrec variant', () => {
    const from = Date.UTC(2026, 3, 25, 12, 0, 0);
    const to = from + 90 * 60_000;
    const a = groundTrack(ISS_TLE, from, to, 30);
    const sat = tleToSatrec(ISS_TLE);
    const b = groundTrackSatrec(sat, new Date(from), 90, 30);
    expect(a).toHaveLength(b.length);
    expect(a[0].lat).toBeCloseTo(b[0].lat, 8);
    expect(a[a.length - 1].lon).toBeCloseTo(b[b.length - 1].lon, 8);
  });
});

describe('orbitalElements', () => {
  it('extracts expected values for ISS', () => {
    const sat = tleToSatrec(ISS_TLE);
    const el = orbitalElements(sat);
    expect(el.inclinationDeg).toBeCloseTo(51.642, 1);
    expect(el.eccentricity).toBeCloseTo(0.0001234, 6);
    expect(el.meanMotionRevPerDay).toBeCloseTo(15.5, 2);
    expect(el.periodMinutes).toBeGreaterThan(91);
    expect(el.periodMinutes).toBeLessThan(94);
    // Perigeo e apogeo entro la fascia LEO ISS
    expect(el.perigeeKm).toBeGreaterThan(350);
    expect(el.perigeeKm).toBeLessThan(450);
    expect(el.apogeeKm).toBeGreaterThan(350);
    expect(el.apogeeKm).toBeLessThan(450);
    // Semi-asse maggiore Terra+~400 km
    expect(el.semiMajorAxisKm).toBeGreaterThan(6700);
    expect(el.semiMajorAxisKm).toBeLessThan(6900);
  });
});

describe('propagazione: mai coordinate NaN (fix Invalid LatLng)', () => {
  it('propagate ritorna coordinate finite in range oppure null, mai NaN', () => {
    const base = Date.parse('2026-04-25T12:00:00Z');
    // Campiona molte date (incluse epoche lontane dove un TLE può degenerare).
    for (let i = 0; i < 200; i++) {
      const d = new Date(base + i * 6 * 3600_000); // ogni 6 h per ~50 giorni
      const p = propagate(ISS_TLE, d);
      if (p !== null) {
        expect(Number.isFinite(p.lat)).toBe(true);
        expect(Number.isFinite(p.lon)).toBe(true);
        expect(p.lat).toBeGreaterThanOrEqual(-90);
        expect(p.lat).toBeLessThanOrEqual(90);
        expect(p.lon).toBeGreaterThanOrEqual(-180);
        expect(p.lon).toBeLessThanOrEqual(180);
      }
    }
  });

  it('groundTrackSatrec non contiene mai punti NaN', () => {
    const sat = tleToSatrec(ISS_TLE);
    expect(sat).not.toBeNull();
    const track = groundTrackSatrec(sat!, new Date(Date.parse('2026-04-25T12:00:00Z')), 90, 30);
    for (const p of track) {
      expect(Number.isFinite(p.lat)).toBe(true);
      expect(Number.isFinite(p.lon)).toBe(true);
    }
  });

  it('propagateSatrec su satrec valido resta finito', () => {
    const sat = tleToSatrec(ISS_TLE);
    const p = propagateSatrec(sat!, new Date(Date.parse('2026-04-25T12:00:00Z')));
    expect(p).not.toBeNull();
    expect(Number.isFinite(p!.lat)).toBe(true);
    expect(Number.isFinite(p!.lon)).toBe(true);
  });
});
