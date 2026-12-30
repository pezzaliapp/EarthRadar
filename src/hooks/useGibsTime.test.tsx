import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { latestGibsTime } from '@/services/gibsLatest';
import { GIBS_BY_ID, gibsTimeFor } from '@/services/gibsLayers';
import { useGibsTime } from './useGibsTime';

vi.mock('@/services/gibsLatest', () => ({ latestGibsTime: vi.fn() }));
const latest = vi.mocked(latestGibsTime);

afterEach(() => vi.clearAllMocks());

describe('useGibsTime', () => {
  it('layer giornaliero: data immediata, nessuna richiesta', () => {
    const viirs = GIBS_BY_ID.gibs_viirs_truecolor;
    const { result } = renderHook(() => useGibsTime(viirs));
    expect(result.current).toBe(gibsTimeFor(viirs));
    expect(latest).not.toHaveBeenCalled();
  });

  it('layer in tempo reale: null finché l’orario non è noto, poi quello pubblicato', async () => {
    latest.mockResolvedValue('2026-12-30T17:10:00Z');
    const { result } = renderHook(() => useGibsTime(GIBS_BY_ID.gibs_clouds_geocolor));
    expect(result.current).toBeNull();
    await waitFor(() => expect(result.current).toBe('2026-12-30T17:10:00Z'));
  });

  it('spento: nessuna richiesta', () => {
    renderHook(() => useGibsTime(GIBS_BY_ID.gibs_clouds_geocolor, false));
    expect(latest).not.toHaveBeenCalled();
  });
});
