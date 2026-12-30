import { TileLayer } from 'react-leaflet';
import { useGibsTime } from '@/hooks/useGibsTime';
import { GIBS_BY_ID, gibsTileUrlAt, type GibsLayer } from '@/services/gibsLayers';
import { useLayersStore, type LayerId } from '@/store/layersStore';

/**
 * Componente generico che renderizza un TileLayer NASA GIBS.
 *
 * - URL costruita via `gibsTileUrlAt()` con l'orario di `useGibsTime`
 * - opacity letta dal layersStore (default 0.7 per overlay GIBS)
 * - per i layer real-time la `key` cambia quando esce un'immagine più
 *   recente, così Leaflet ricarica i tile
 *
 * Si aspetta un `layerId` valido per un layer di categoria `overlay`. Se non
 * trova il layer (es. id sconosciuto) ritorna null silenziosamente.
 */
interface Props {
  layerId: LayerId;
}

export default function GibsOverlay({ layerId }: Props) {
  const enabled = useLayersStore((s) => s.overlays[layerId]?.enabled ?? false);
  const opacity = useLayersStore((s) => s.overlays[layerId]?.opacity ?? 0.7);
  const layer: GibsLayer | undefined = GIBS_BY_ID[layerId];

  const time = useGibsTime(layer, enabled);

  if (!enabled || !layer || !time) return null;

  return (
    <TileLayer
      key={`${layer.id}:${time}`}
      url={gibsTileUrlAt(layer, time)}
      attribution={layer.attribution}
      maxNativeZoom={layer.maxZoom}
      maxZoom={9}
      opacity={opacity}
      crossOrigin
      tileSize={256}
    />
  );
}
