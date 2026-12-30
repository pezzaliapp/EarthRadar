import { useEffect, useState } from 'react';
import { Pane, TileLayer } from 'react-leaflet';
import { useGibsTime } from '@/hooks/useGibsTime';
import { GIBS_BY_ID, gibsTileUrl, gibsTileUrlAt } from '@/services/gibsLayers';

const GOES = GIBS_BY_ID.gibs_clouds_geocolor;
const VIIRS = GIBS_BY_ID.gibs_viirs_truecolor;

/**
 * Sfondo "GOES live". GOES-East inquadra solo Americhe e Atlantico: altrove
 * (Europa compresa) è trasparente e si vede VIIRS del giorno prima.
 *
 * I due livelli stanno in un pannello proprio, sotto a quello dei tile
 * (z-index 200). L'opacità si applica al pannello intero: sul solo GOES
 * lascerebbe trasparire le nuvole di ieri sotto quelle di oggi.
 */
export default function GoesBaseLayer({ opacity }: { opacity: number }) {
  const time = useGibsTime(GOES);
  const [pane, setPane] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (pane) pane.style.opacity = String(opacity);
  }, [pane, opacity]);

  return (
    <Pane name="goes-base" ref={setPane} style={{ zIndex: 150 }}>
      <TileLayer
        url={gibsTileUrl(VIIRS)}
        attribution={VIIRS.attribution}
        maxNativeZoom={VIIRS.maxZoom}
        maxZoom={9}
        zIndex={0}
        crossOrigin
      />
      {time && (
        <TileLayer
          key={time}
          url={gibsTileUrlAt(GOES, time)}
          attribution={GOES.attribution}
          maxNativeZoom={GOES.maxZoom}
          maxZoom={9}
          zIndex={1}
          crossOrigin
        />
      )}
    </Pane>
  );
}
