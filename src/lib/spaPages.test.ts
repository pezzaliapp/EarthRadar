import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SPA_PAGES } from './spaPages';

describe('SPA_PAGES', () => {
  it('contiene tutte e sole le route di App.tsx, tranne Home e jolly', () => {
    const app = readFileSync('src/App.tsx', 'utf8');
    const routes = [...app.matchAll(/<Route path="\/([^"]+)"/g)].map((m) => m[1]);
    expect(routes.length).toBeGreaterThan(0);
    expect([...SPA_PAGES].sort()).toEqual(routes.sort());
  });
});
