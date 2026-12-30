import { useMemo, useRef } from 'react';
import { TileLayer } from 'react-leaflet';
import type L from 'leaflet';
import { useLayersStore } from '@/store/layersStore';
import { useGibsTime } from '@/hooks/useGibsTime';
import { GIBS_BY_ID, gibsTileUrlAt } from '@/services/gibsLayers';

const OSM_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

/**
 * Tile layer base della mappa. Cambia in base a `baseLayer` di layersStore.
 *  - 'osm'                → OpenStreetMap standard
 *  - 'gibs_*'             → tile NASA GIBS WMTS REST
 *
 * Il `key` cambia con id+date così Leaflet ricarica i tile quando cambia layer
 * o quando per il layer real-time esce un'immagine più recente.
 */
export default function SatelliteTileLayer() {
  const baseLayer = useLayersStore((s) => s.baseLayer);
  const layerOpacity = useLayersStore((s) => s.overlays[baseLayer]?.opacity ?? 1);
  const ref = useRef<L.TileLayer>(null);
  const time = useGibsTime(GIBS_BY_ID[baseLayer]);

  const computed = useMemo(() => {
    if (baseLayer === 'osm') {
      return {
        url: OSM_URL,
        attribution: OSM_ATTR,
        maxNativeZoom: 19,
        maxZoom: 19,
        key: 'osm',
      };
    }
    const def = GIBS_BY_ID[baseLayer];
    if (!def) {
      return {
        url: OSM_URL,
        attribution: OSM_ATTR,
        maxNativeZoom: 19,
        maxZoom: 19,
        key: 'osm-fallback',
      };
    }
    if (!time) return null; // ultima immagine non ancora nota
    return {
      url: gibsTileUrlAt(def, time),
      attribution: def.attribution,
      maxNativeZoom: def.maxZoom,
      maxZoom: 9,
      key: `${def.id}:${time}`,
    };
  }, [baseLayer, time]);

  if (!computed) return null;

  return (
    <TileLayer
      ref={ref}
      key={computed.key}
      url={computed.url}
      attribution={computed.attribution}
      maxNativeZoom={computed.maxNativeZoom}
      maxZoom={computed.maxZoom}
      opacity={layerOpacity}
      // Sotto agli overlay (zIndex 1): ricreato a ogni cambio, finirebbe in cima.
      zIndex={0}
      noWrap={false}
      crossOrigin
      tileSize={256}
    />
  );
}

