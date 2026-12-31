import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import en from '@/i18n/en.json';
import it_ from '@/i18n/it.json';
import { SPA_PAGES, pageFromPath, withPageMeta, type PageId } from './spaPages';

describe('SPA_PAGES', () => {
  it('contiene tutte e sole le route di App.tsx, tranne Home e jolly', () => {
    const app = readFileSync('src/App.tsx', 'utf8');
    const routes = [...app.matchAll(/<Route path="\/([^"]+)"/g)].map((m) => m[1]);
    expect(routes.length).toBeGreaterThan(0);
    expect([...SPA_PAGES].sort()).toEqual(routes.sort());
  });
});

const PAGES: PageId[] = ['home', ...SPA_PAGES];

describe('pageFromPath', () => {
  it('riconosce le pagine, anche con la barra finale, e usa la Home per il resto', () => {
    expect(pageFromPath('/')).toBe('home');
    expect(pageFromPath('/education')).toBe('education');
    expect(pageFromPath('/education/')).toBe('education');
    expect(pageFromPath('/nonesiste')).toBe('home');
  });
});

describe('testi delle pagine', () => {
  it('ogni pagina ha titolo e descrizione propri nelle due lingue', () => {
    for (const dict of [it_, en]) {
      expect(new Set(PAGES.map((p) => dict.meta[p].title)).size).toBe(PAGES.length);
      expect(new Set(PAGES.map((p) => dict.meta[p].description)).size).toBe(PAGES.length);
    }
  });
});

describe('withPageMeta', () => {
  const html = readFileSync('index.html', 'utf8');

  it('scrive titolo, indirizzo e immagine, e si può riapplicare per un altra pagina', () => {
    const home = withPageMeta(html, 'home', it_.meta.home);
    const about = withPageMeta(home, 'about', it_.meta.about);
    const doc = new DOMParser().parseFromString(about, 'text/html');
    const og = (p: string) => doc.querySelector(`meta[property="og:${p}"]`)?.getAttribute('content');
    expect(doc.querySelectorAll('title')).toHaveLength(1);
    expect(doc.title).toBe(it_.meta.about.title);
    expect(og('description')).toBe(it_.meta.about.description);
    expect(og('url')).toBe('https://www.alessandropezzali.it/EarthRadar/about');
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(og('url'));
    expect(og('image')).toBe('https://www.alessandropezzali.it/EarthRadar/og-image.jpg');
  });

  it('protegge i caratteri speciali e segnala un blocco mancante', () => {
    const meta = { title: 'A "B" <C> $& D', description: 'x & y' };
    const doc = new DOMParser().parseFromString(withPageMeta(html, 'home', meta), 'text/html');
    expect(doc.title).toBe(meta.title);
    expect(() => withPageMeta('<html></html>', 'home', meta)).toThrow(/page-meta/);
  });
});
