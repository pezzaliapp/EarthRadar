import { describe, expect, it } from 'vitest';
import { makeBlackTransparent } from './noDataTransparency';

describe('makeBlackTransparent', () => {
  it('rende trasparente solo il nero puro e lascia intatti i dati', () => {
    const px = new Uint8ClampedArray([
      ...[0, 0, 0, 255], // No Data
      ...[142, 133, 166, 255], // densità minima della colormap LIS
      ...[1, 0, 0, 255],
      ...[0, 0, 1, 255],
    ]);
    makeBlackTransparent(px);
    expect([...px]).toEqual([0, 0, 0, 0, 142, 133, 166, 255, 1, 0, 0, 255, 0, 0, 1, 255]);
  });
});
