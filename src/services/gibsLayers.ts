/**
 * NASA GIBS WMTS REST tile templates (no API key needed).
 *
 * Documentazione: https://nasa-gibs.github.io/gibs-api-docs/
 *
 * Decisione 1 delle "Chiarificazioni post-review iniziale":
 *   - layer giornalieri → publicano con ~1 giorno di delay → si usa `date - 1 day`.
 *   - layer real-time (GOES GeoColor, GOES-GLM) → NO shift, si usa timestamp arrotondato.
 *   - layer statici (Black Marble 2016) → `staticDate` fissa.
 *
 * Categoria:
 *   - `base`     : tile sostitutivi del fondo mappa (mutuamente esclusivi).
 *   - `overlay`  : tile parzialmente trasparenti, stackabili sopra altri layer.
 */

export type GibsCategory = 'base' | 'overlay';

export interface GibsLayer {
  id: string;
  name: { it: string; en: string };
  description: { it: string; en: string };
  /** URL template con `{date}` come placeholder (e `{bbox}` per il WMS, vedi `GIBS_WMS_OPTIONS`). */
  url: string;
  attribution: string;
  /** Max zoom raggiungibile dal server. */
  maxZoom: number;
  matrixSet: string;
  format: 'jpg' | 'png';
  category: GibsCategory;
  /** Se `true` il timestamp viene formattato come ISO sub-giornaliero (real-time). */
  isRealTime?: boolean;
  /** Se impostato, il template usa **sempre** questa data invece di calcolarla. */
  staticDate?: string;
  /** Granularità di arrotondamento per layer real-time, in minuti. Default 10. */
  realTimeStepMin?: number;
  /** Buffer di sicurezza in minuti dal "now" per layer real-time (per coprire latenza pubblicazione). Default 15. */
  realTimeLagMin?: number;
}

const TIME = '{date}';
const GIBS_ATTR =
  '<a href="https://earthdata.nasa.gov/eosdis/science-system-description/eosdis-components/gibs">NASA GIBS</a>';

export const GIBS_LAYERS: GibsLayer[] = [
  // --- BASE LAYERS (mutuamente esclusivi) ---
  {
    id: 'gibs_modis_truecolor',
    name: { it: 'MODIS Aqua (vero colore)', en: 'MODIS Aqua (true color)' },
    description: {
      it: 'Vero colore diurno, sensore MODIS sul satellite Aqua. Aggiornato 1×/giorno.',
      en: 'Daytime true color from the MODIS sensor on Aqua. Updated once a day.',
    },
    url: `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Aqua_CorrectedReflectance_TrueColor/default/${TIME}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`,
    attribution: GIBS_ATTR,
    maxZoom: 9,
    matrixSet: 'GoogleMapsCompatible_Level9',
    format: 'jpg',
    category: 'base',
  },
  {
    id: 'gibs_viirs_truecolor',
    name: { it: 'VIIRS NOAA-20 (vero colore)', en: 'VIIRS NOAA-20 (true color)' },
    description: {
      it: 'Vero colore diurno, sensore VIIRS sul satellite NOAA-20. Spesso più definito di MODIS.',
      en: 'Daytime true color from the VIIRS sensor on NOAA-20. Usually sharper than MODIS.',
    },
    url: `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_NOAA20_CorrectedReflectance_TrueColor/default/${TIME}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`,
    attribution: GIBS_ATTR,
    maxZoom: 9,
    matrixSet: 'GoogleMapsCompatible_Level9',
    format: 'jpg',
    category: 'base',
  },
  {
    id: 'gibs_blackmarble',
    name: { it: 'VIIRS Black Marble (luci 2016)', en: 'VIIRS Black Marble (2016 lights)' },
    description: {
      it: 'Luci notturne globali catturate da VIIRS nel 2016. Statico.',
      en: 'Global nighttime lights captured by VIIRS in 2016. Static layer.',
    },
    url: `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/${TIME}/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png`,
    attribution: `${GIBS_ATTR} · Black Marble`,
    maxZoom: 8,
    matrixSet: 'GoogleMapsCompatible_Level8',
    format: 'png',
    category: 'base',
    staticDate: '2016-01-01',
  },
  {
    id: 'gibs_clouds_geocolor',
    name: { it: 'GOES GeoColor (nuvole live)', en: 'GOES GeoColor (live clouds)' },
    description: {
      it: 'Composito GOES-East ABI GeoColor, aggiornato ogni ~10 minuti. Diurno + notturno.',
      en: 'GOES-East ABI GeoColor composite, updated every ~10 minutes. Day + night.',
    },
    url: `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/GOES-East_ABI_GeoColor/default/${TIME}/GoogleMapsCompatible_Level7/{z}/{y}/{x}.png`,
    attribution: `${GIBS_ATTR} · NOAA GOES-East`,
    maxZoom: 7,
    matrixSet: 'GoogleMapsCompatible_Level7',
    format: 'png',
    category: 'base',
    isRealTime: true,
    realTimeStepMin: 10,
    // Solo stima di riserva: l'orario vero arriva da `gibsLatest.ts`.
    realTimeLagMin: 60,
  },
  // --- OVERLAY LAYERS (semitrasparenti, stackabili) ---
  {
    id: 'gibs_temperature',
    name: { it: 'Temperatura superficie (AIRS)', en: 'Surface temperature (AIRS)' },
    description: {
      it: 'Temperatura aria superficie diurna AIRS L2. Gradiente blu→rosso.',
      en: 'AIRS L2 daytime surface air temperature. Blue→red gradient.',
    },
    url: `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/AIRS_L2_Surface_Air_Temperature_Day/default/${TIME}/GoogleMapsCompatible_Level6/{z}/{y}/{x}.png`,
    attribution: GIBS_ATTR,
    maxZoom: 6,
    matrixSet: 'GoogleMapsCompatible_Level6',
    format: 'png',
    category: 'overlay',
  },
  {
    id: 'gibs_aerosol',
    name: { it: 'Aerosol (AOD MODIS)', en: 'Aerosol (MODIS AOD)' },
    description: {
      it: 'Aerosol Optical Depth combinato MODIS Terra + Aqua. Indica polveri, fumo, smog.',
      en: 'Combined MODIS Terra + Aqua Aerosol Optical Depth. Dust, smoke, smog.',
    },
    url: `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Combined_Value_Added_AOD/default/${TIME}/GoogleMapsCompatible_Level6/{z}/{y}/{x}.png`,
    attribution: GIBS_ATTR,
    maxZoom: 6,
    matrixSet: 'GoogleMapsCompatible_Level6',
    format: 'png',
    category: 'overlay',
  },
  {
    id: 'gibs_fires',
    name: { it: 'Incendi attivi (VIIRS)', en: 'Active fires (VIIRS)' },
    description: {
      it: 'Punti di calore di ieri e oggi da VIIRS NOAA-20: incendi, ma anche impianti industriali e vulcani.',
      en: 'Heat detections from yesterday and today by VIIRS NOAA-20: fires, but also industrial sites and volcanoes.',
    },
    // GIBS pubblica gli incendi solo come vettori: il WMS li disegna in PNG.
    url: `https://gibs.earthdata.nasa.gov/wms/epsg3857/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=VIIRS_NOAA20_Thermal_Anomalies_375m_All&STYLES=&FORMAT=image/png&TRANSPARENT=TRUE&CRS=EPSG:3857&WIDTH=256&HEIGHT=256&TIME=${TIME}&BBOX={bbox}`,
    attribution: GIBS_ATTR,
    maxZoom: 9,
    matrixSet: 'EPSG:3857',
    format: 'png',
    category: 'overlay',
  },
  {
    id: 'gibs_snow',
    name: { it: 'Copertura nevosa (VIIRS)', en: 'Snow cover (VIIRS)' },
    description: {
      it: 'Copertura nevosa VIIRS NOAA-20. Aggiornata 1×/giorno.',
      en: 'VIIRS NOAA-20 snow cover. Updated once a day.',
    },
    url: `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_NOAA20_NDSI_Snow_Cover/default/${TIME}/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png`,
    attribution: GIBS_ATTR,
    maxZoom: 8,
    matrixSet: 'GoogleMapsCompatible_Level8',
    format: 'png',
    category: 'overlay',
  },
  {
    id: 'gibs_seaice',
    name: { it: 'Ghiaccio marino (GHRSST MUR)', en: 'Sea ice (GHRSST MUR)' },
    description: {
      it: 'Concentrazione del ghiaccio marino dall’analisi globale GHRSST MUR. Aggiornata 1×/giorno.',
      en: 'Sea ice concentration from the GHRSST MUR global analysis. Updated once a day.',
    },
    url: `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/GHRSST_L4_MUR_Sea_Ice_Concentration/default/${TIME}/GoogleMapsCompatible_Level7/{z}/{y}/{x}.png`,
    attribution: GIBS_ATTR,
    maxZoom: 7,
    matrixSet: 'GoogleMapsCompatible_Level7',
    format: 'png',
    category: 'overlay',
  },
];

export const GIBS_BY_ID: Record<string, GibsLayer> = Object.fromEntries(
  GIBS_LAYERS.map((l) => [l.id, l]),
);

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

function formatDateOnly(d: Date): string {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

function formatIso(d: Date): string {
  return `${formatDateOnly(d)}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}Z`;
}

/**
 * Calcola il timestamp da iniettare nel template del layer.
 *  - staticDate          → ritorna staticDate
 *  - isRealTime=true     → arrotonda a `realTimeStepMin` indietro nel tempo, applica `realTimeLagMin`
 *  - daily layer (default) → date - 1 giorno, ISO date-only
 */
export function gibsTimeFor(layer: GibsLayer, now: Date = new Date()): string {
  if (layer.staticDate) return layer.staticDate;
  if (layer.isRealTime) {
    const stepMin = layer.realTimeStepMin ?? 10;
    const lagMin = layer.realTimeLagMin ?? 15;
    const ts = now.getTime() - lagMin * 60_000;
    const stepMs = stepMin * 60_000;
    const rounded = new Date(Math.floor(ts / stepMs) * stepMs);
    return formatIso(rounded);
  }
  const yesterday = new Date(now.getTime() - 86_400_000);
  return formatDateOnly(yesterday);
}

/** URL del tile pronto da passare a TileLayer di Leaflet. */
export function gibsTileUrl(layer: GibsLayer, now: Date = new Date()): string {
  return gibsTileUrlAt(layer, gibsTimeFor(layer, now));
}

/** Come `gibsTileUrl`, per un orario già noto (vedi `gibsLatest.ts`). */
export function gibsTileUrlAt(layer: GibsLayer, time: string): string {
  return layer.url.replace('{date}', time);
}

/** Metà lato del mondo in EPSG:3857, in metri. */
const WORLD_HALF_M = 20037508.342789244;

/** Riquadro EPSG:3857 di un tile, nel formato BBOX del WMS. */
export function tileBbox({ x, y, z }: { x: number; y: number; z: number }): string {
  const size = (2 * WORLD_HALF_M) / 2 ** z;
  const west = x * size - WORLD_HALF_M;
  const north = WORLD_HALF_M - y * size;
  return [west, north - size, west + size, north].map((v) => v.toFixed(2)).join(',');
}

/** Opzioni TileLayer per i template WMS: Leaflet riempie `{bbox}` chiamando la funzione. */
export const GIBS_WMS_OPTIONS = { bbox: tileBbox };

/** Giorni (UTC) da mostrare per gli incendi: ieri, completo, e oggi, parziale. */
export function gibsFireDays(now: Date = new Date()): string[] {
  return [gibsTimeFor(GIBS_BY_ID.gibs_fires, now), formatDateOnly(now)];
}

/** Layer raggruppati per categoria, comodi per la UI del LayerPanel. */
export const GIBS_BASE_LAYERS = GIBS_LAYERS.filter((l) => l.category === 'base');
export const GIBS_OVERLAY_LAYERS = GIBS_LAYERS.filter((l) => l.category === 'overlay');

/**
 * Soglia oltre la quale mostriamo un warning all'utente perché ogni overlay
 * GIBS attivo equivale a un set di tile in più scaricati dal CDN NASA.
 * 3 è il numero a cui in mobile 4G iniziamo a vedere ritardi percepibili.
 */
export const GIBS_OVERLAY_WARN_THRESHOLD = 3;

export interface GibsOverlayActive {
  id: string;
  shortLabel: string;
}

/**
 * Filtra il record `overlays` dello store ai soli overlay GIBS attivi.
 * Esposto per i panel (LayerPanel warning, attribution chip, badge contatore).
 *
 * NB: non considera `category === 'base'`, che vive in `baseLayer` separato.
 */
export function activeGibsOverlays(
  overlaysState: Record<string, { enabled: boolean }>,
): GibsOverlayActive[] {
  const out: GibsOverlayActive[] = [];
  for (const layer of GIBS_OVERLAY_LAYERS) {
    if (overlaysState[layer.id]?.enabled) {
      out.push({ id: layer.id, shortLabel: shortLabelFor(layer.id) });
    }
  }
  return out;
}

/** Etichetta corta per l'attribution chip (no i18n: nomi tecnici di sensori). */
function shortLabelFor(id: string): string {
  switch (id) {
    case 'gibs_temperature':
      return 'AIRS';
    case 'gibs_aerosol':
      return 'MODIS AOD';
    case 'gibs_fires':
      return 'VIIRS Fires';
    case 'gibs_snow':
      return 'VIIRS Snow';
    case 'gibs_seaice':
      return 'MUR Sea Ice';
    default:
      return id;
  }
}
