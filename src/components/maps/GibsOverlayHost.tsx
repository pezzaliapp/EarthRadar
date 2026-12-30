import { useLayersStore, type LayerId } from '@/store/layersStore';
import { GIBS_OVERLAY_LAYERS } from '@/services/gibsLayers';
import GibsOverlay from '@/components/overlays/GibsOverlay';
import GibsFiresOverlay from '@/components/overlays/GibsFiresOverlay';
import { firmsMapKey } from '@/services/firmsApi';

/**
 * Monta un <GibsOverlay /> per ogni overlay GIBS attualmente abilitato nel
 * layersStore. È pensato per stare *dentro* il MapContainer, subito dopo il
 * base layer e prima dei marker dati (z-order: base < gibs overlay <
 * terminator < markers).
 *
 * Caso speciale `gibs_fires`: è un WMS su due giorni, disegnato da
 * `GibsFiresOverlay`. Lo escludiamo se il layer "Incendi" è attivo senza map
 * key, perché in quel caso Home disegna già le stesse immagini.
 */
export default function GibsOverlayHost() {
  const overlays = useLayersStore((s) => s.overlays);
  const firmsEnabled = useLayersStore((s) => s.overlays.firms?.enabled ?? false);
  const firmsHasKey = firmsMapKey() !== null;

  return (
    <>
      {GIBS_OVERLAY_LAYERS.map((layer) => {
        const id = layer.id as LayerId;
        const isEnabled = overlays[id]?.enabled ?? false;
        if (!isEnabled) return null;
        if (id === 'gibs_fires') {
          if (firmsEnabled && !firmsHasKey) return null;
          return <GibsFiresOverlay key={id} opacity={overlays[id].opacity} />;
        }
        return <GibsOverlay key={id} layerId={id} />;
      })}
    </>
  );
}
