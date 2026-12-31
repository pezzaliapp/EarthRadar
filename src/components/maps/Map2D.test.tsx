import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Map2D from './Map2D';

vi.mock('./SatelliteTileLayer', () => ({ default: () => null }));
vi.mock('./GibsOverlayHost', () => ({ default: () => null }));
vi.mock('@/components/overlays/TerminatorOverlay', () => ({ default: () => null }));

afterEach(cleanup);

describe('Map2D', () => {
  it('tiene lo zoom in alto a destra, lontano dal pannello radar in basso', () => {
    const { container } = render(<Map2D />);
    expect(
      container.querySelector('.leaflet-top.leaflet-right .leaflet-control-zoom'),
    ).not.toBeNull();
    expect(container.querySelector('.leaflet-bottom .leaflet-control-zoom')).toBeNull();
  });
});
