import { useEffect, useState } from 'react';
import { TileLayer } from 'react-leaflet';
import { GIBS_BY_ID, GIBS_WMS_OPTIONS, gibsFireDays, gibsTileUrlAt } from '@/services/gibsLayers';

const REFRESH_MS = 30 * 60 * 1000; // = cache del service worker per il WMS

/**
 * Incendi attivi NASA GIBS (VIIRS NOAA-20), senza chiave: punti rossi disegnati
 * dal servizio WMS. Mostra ieri (completo) e oggi (si riempie durante la
 * giornata), ricaricati ogni 30 minuti.
 *
 * Usato sia dal layer "Incendi" quando `VITE_FIRMS_MAP_KEY` manca, sia
 * dall'overlay `gibs_fires`.
 */
export default function GibsFiresOverlay({ opacity }: { opacity: number }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), REFRESH_MS);
    return () => window.clearInterval(id);
  }, []);

  const layer = GIBS_BY_ID.gibs_fires;
  return (
    <>
      {gibsFireDays(new Date(now)).map((day) => (
        <TileLayer
          key={`${day}:${now}`}
          url={gibsTileUrlAt(layer, day)}
          attribution={layer.attribution}
          opacity={opacity}
          maxZoom={layer.maxZoom}
          crossOrigin
          {...GIBS_WMS_OPTIONS}
        />
      ))}
    </>
  );
}
