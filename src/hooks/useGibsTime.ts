import { useEffect, useState } from 'react';
import { latestGibsTime } from '@/services/gibsLatest';
import { gibsTimeFor, type GibsLayer } from '@/services/gibsLayers';

const POLL_MS = 5 * 60 * 1000; // = TTL in gibsLatest

/**
 * Orario dell'immagine da mostrare per un layer GIBS. Per i layer in tempo
 * reale è l'ultima pubblicata, ricontrollata ogni 5 minuti: `null` finché non
 * è nota, così non si chiedono tile inesistenti.
 */
export function useGibsTime(layer: GibsLayer | undefined, enabled = true): string | null {
  const [latest, setLatest] = useState<{ id: string; time: string } | null>(null);

  useEffect(() => {
    if (!enabled || !layer?.isRealTime) return;
    let cancelled = false;
    const load = async () => {
      const time = await latestGibsTime(layer);
      if (!cancelled) setLatest({ id: layer.id, time });
    };
    void load();
    const id = window.setInterval(() => void load(), POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [enabled, layer]);

  if (!layer) return null;
  if (!layer.isRealTime) return gibsTimeFor(layer);
  return latest?.id === layer.id ? latest.time : null;
}
