import { act, render } from '@testing-library/react';
import { MapContainer, TileLayer } from 'react-leaflet';
import { afterEach, describe, expect, it } from 'vitest';
import { useLayersStore } from '@/store/layersStore';
import SatelliteTileLayer from './SatelliteTileLayer';

const initial = useLayersStore.getState();
afterEach(() => useLayersStore.setState(initial, true));

/** z-index dei livelli a immagini della mappa: sfondo e overlay. */
function zIndexes(root: HTMLElement) {
  const layers = [...root.querySelectorAll<HTMLElement>('.leaflet-tile-pane .leaflet-layer')];
  const z = (el?: HTMLElement) => Number(el?.style.zIndex);
  return {
    count: layers.length,
    base: z(layers.find((l) => !l.classList.contains('overlay-di-prova'))),
    overlay: z(layers.find((l) => l.classList.contains('overlay-di-prova'))),
  };
}

describe('SatelliteTileLayer', () => {
  it('resta sotto gli overlay anche dopo un cambio di sfondo', () => {
    useLayersStore.setState({ baseLayer: 'gibs_viirs_truecolor' });
    const { container } = render(
      <MapContainer center={[45, 10]} zoom={3}>
        <SatelliteTileLayer />
        <TileLayer url="https://example.test/{z}/{x}/{y}.png" className="overlay-di-prova" />
      </MapContainer>,
    );
    act(() => useLayersStore.setState({ baseLayer: 'gibs_modis_truecolor' }));

    const { count, base, overlay } = zIndexes(container);
    expect(count).toBe(2);
    expect(base).toBeLessThan(overlay);
  });
});
