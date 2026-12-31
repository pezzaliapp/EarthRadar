import L from 'leaflet';
import { makeBlackTransparent } from '@/lib/noDataTransparency';

/**
 * Tile dei fulmini disegnati su canvas, con il nero "No Data" trasparente.
 *
 * Estende GridLayer e non TileLayer: quest'ultimo gestisce gli elementi come
 * <img> (src, complete) e scarterebbe i canvas a ogni cambio di zoom.
 */
export class LightningTiles extends L.GridLayer {
  constructor(
    private readonly urlTemplate: string,
    options: L.GridLayerOptions,
  ) {
    super(options);
  }

  protected createTile(coords: L.Coords, done: L.DoneCallback): HTMLElement {
    const canvas = document.createElement('canvas');
    const img = new Image();
    // Necessario per leggere i pixel: GIBS risponde con CORS aperto.
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('canvas 2D non disponibile');
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
        makeBlackTransparent(data.data);
        ctx.putImageData(data, 0, 0);
        done(undefined, canvas);
      } catch (error) {
        // Meglio nessun tile che un tile nero sopra la mappa.
        canvas.width = 0;
        done(error as Error, canvas);
      }
    };
    img.onerror = () => done(new Error('tile fulmini non disponibile'), canvas);
    img.src = L.Util.template(this.urlTemplate, { x: coords.x, y: coords.y, z: coords.z });
    return canvas;
  }
}
