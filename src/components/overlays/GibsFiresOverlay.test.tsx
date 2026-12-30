import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import GibsFiresOverlay from './GibsFiresOverlay';

vi.mock('react-leaflet', () => ({
  TileLayer: ({ url, opacity }: { url: string; opacity: number }) => (
    <i data-testid="tiles" data-url={url} data-opacity={opacity} />
  ),
}));

const days = (els: HTMLElement[]) =>
  els.map((el) => new URL(el.dataset.url ?? '').searchParams.get('TIME'));

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-31T23:45:00Z'));
});
afterEach(() => vi.useRealTimers());

describe('GibsFiresOverlay', () => {
  it('mostra ieri e oggi (UTC) con l’opacità richiesta', () => {
    const { getAllByTestId } = render(<GibsFiresOverlay opacity={0.4} />);
    expect(days(getAllByTestId('tiles'))).toEqual(['2026-12-30', '2026-12-31']);
    expect(getAllByTestId('tiles')[0].dataset.opacity).toBe('0.4');
  });

  it('passa al giorno nuovo mentre l’app è aperta', () => {
    const { getAllByTestId } = render(<GibsFiresOverlay opacity={1} />);
    act(() => vi.advanceTimersByTime(30 * 60 * 1000));
    expect(days(getAllByTestId('tiles'))).toEqual(['2026-12-31', '2027-01-01']);
  });
});
