/**
 * Rende trasparenti i pixel nero puro (0,0,0) di un'immagine RGBA, sul posto.
 *
 * Alcuni layer GIBS (es. la climatologia LIS) sono PNG senza canale alfa: la
 * colormap NASA indica 0,0,0 come "No Data, transparent", ma il tile lo
 * disegna opaco e coprirebbe la mappa. Gli altri colori restano intatti.
 */
export function makeBlackTransparent(rgba: Uint8ClampedArray): void {
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i] === 0 && rgba[i + 1] === 0 && rgba[i + 2] === 0) rgba[i + 3] = 0;
  }
}
