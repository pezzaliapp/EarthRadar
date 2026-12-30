import { describe, expect, it } from 'vitest';
import { camStatus, celestrakUnreachable, decideIssue, freshness, renderReport, sample, tileStatus } from './sourceHealthCore.mjs';

const NOW = Date.parse('2026-12-30T14:23:00Z');
const HOUR = 3_600_000;
const r = (id, status) => ({ id, name: `Fonte ${id}`, status, detail: 'x' });

describe('sourceHealthCore — esiti', () => {
  it('segnala dati fermi o senza data', () => {
    expect(freshness(NOW - HOUR, 2 * HOUR, NOW).status).toBe('ok');
    expect(freshness(NOW - 3 * HOUR, 2 * HOUR, NOW).status).toBe('fail');
    expect(freshness(NaN, 2 * HOUR, NOW).status).toBe('fail');
  });

  it('distingue un ritardo di pubblicazione da un layer fermo', () => {
    expect(tileStatus(null, null).status).toBe('ok');
    expect(tileStatus('HTTP 404', null).status).toBe('warn');
    expect(tileStatus('HTTP 404', 'HTTP 404').status).toBe('fail');
  });

  it('campiona in modo distribuito e stabile', () => {
    expect(sample([1, 2], 4)).toEqual([1, 2]);
    expect(sample([0, 1, 2, 3, 4, 5, 6, 7], 4)).toEqual([0, 2, 4, 6]);
  });

  it('tollera le webcam spente ma non una fonte tutta muta', () => {
    expect(camStatus([null, null, 'HTTP 404']).status).toBe('ok');
    expect(camStatus([null, 'x', 'x', 'x', 'x']).status).toBe('warn');
    expect(camStatus(['HTTP 503', 'HTTP 503'])).toEqual({
      status: 'fail',
      detail: '0 webcam su 2 attive (HTTP 503)',
    });
  });

  it('non scambia per guasto un blocco di CelesTrak verso i server cloud', () => {
    expect(celestrakUnreachable('connessione fallita').status).toBe('warn');
    expect(celestrakUnreachable('HTTP 500').status).toBe('fail');
  });

  it('mette i guasti in cima al riepilogo', () => {
    const report = renderReport([r('a', 'ok'), r('b', 'fail')], NOW);
    expect(report).toContain('non funzionanti: 1 su 2');
    expect(report.indexOf('Fonte b')).toBeLessThan(report.indexOf('Fonte a'));
    expect(report).toContain('2026-12-30 14:23 UTC');
  });
});

describe('sourceHealthCore — segnalazione', () => {
  const open = (...ids) => ({ number: 7, body: renderReport(ids.map((id) => r(id, 'fail')), NOW) });

  it('non apre nulla se è tutto a posto o c’è solo un ritardo', () => {
    expect(decideIssue(null, [r('a', 'ok'), r('b', 'warn')], NOW)).toEqual({ type: 'none' });
  });

  it('apre una issue al primo guasto', () => {
    expect(decideIssue(null, [r('a', 'fail')], NOW).type).toBe('create');
  });

  it('non notifica di nuovo se i guasti sono gli stessi', () => {
    const action = decideIssue(open('b', 'a'), [r('a', 'fail'), r('b', 'fail')], NOW);
    expect(action).toMatchObject({ type: 'update', number: 7, comment: null });
  });

  it('commenta quando cambia l’elenco dei guasti', () => {
    const action = decideIssue(open('a'), [r('a', 'ok'), r('b', 'fail')], NOW);
    expect(action.comment).toContain('Non funzionano più: Fonte b');
    expect(action.comment).toContain('Tornate a posto: Fonte a');
  });

  it('chiude la issue quando torna tutto a posto', () => {
    expect(decideIssue(open('a'), [r('a', 'ok')], NOW)).toMatchObject({ type: 'close', number: 7 });
  });
});
