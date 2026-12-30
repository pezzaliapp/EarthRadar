import { act, render, waitFor } from '@testing-library/react';
import { MapContainer } from 'react-leaflet';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { latestGibsTime } from '@/services/gibsLatest';
import { useLayersStore } from '@/store/layersStore';
import SatelliteTileLayer from './SatelliteTileLayer';

vi.mock('@/services/gibsLatest', () => ({ latestGibsTime: vi.fn() }));

const initial = useLayersStore.getState();
beforeEach(() => {
  vi.mocked(latestGibsTime).mockResolvedValue('2026-12-30T17:10:00Z');
  useLayersStore.setState({ baseLayer: 'gibs_clouds_geocolor' });
});
afterEach(() => useLayersStore.setState(initial, true));

const pane = (root: HTMLElement) => root.querySelector<HTMLElement>('.leaflet-goes-base-pane');
const layers = (root: HTMLElement) => [
  ...(pane(root)?.querySelectorAll<HTMLElement>('.leaflet-layer') ?? []),
];

function renderMap() {
  return render(
    <MapContainer center={[45, 10]} zoom={3}>
      <SatelliteTileLayer />
    </MapContainer>,
  ).container;
}

describe('sfondo GOES live', () => {
  it('mostra subito VIIRS e poi GOES sopra', async () => {
    const root = renderMap();
    expect(layers(root).map((l) => l.style.zIndex)).toEqual(['0']);
    await waitFor(() => expect(layers(root).map((l) => l.style.zIndex)).toEqual(['0', '1']));
  });

  it('applica l’opacità ai due livelli insieme, non al solo GOES', async () => {
    const root = renderMap();
    await waitFor(() => expect(layers(root)).toHaveLength(2));
    act(() => useLayersStore.getState().setOpacity('gibs_clouds_geocolor', 0.4));
    expect(pane(root)?.style.opacity).toBe('0.4');
    expect(layers(root).every((l) => ['', '1'].includes(l.style.opacity))).toBe(true);
  });

  it('sparisce quando si sceglie un altro sfondo', async () => {
    const root = renderMap();
    await waitFor(() => expect(layers(root)).toHaveLength(2));
    act(() => useLayersStore.setState({ baseLayer: 'osm' }));
    expect(pane(root)).toBeNull();
    expect(root.querySelectorAll('.leaflet-tile-pane .leaflet-layer')).toHaveLength(1);
  });
});
