// @ts-check
/**
 * sourceHealthCore.mjs — logica pura (senza I/O) del controllo delle fonti.
 * Usata da `sourceHealth.mjs` e dai test.
 *
 *  ok   = la fonte risponde con dati validi e recenti
 *  warn = ritardo tollerabile: riportato, ma non apre segnalazioni
 *  fail = nell'app il layer è vuoto, incompleto o fermo
 */

/**
 * @typedef {'ok' | 'warn' | 'fail'} Status
 * @typedef {{ id: string, name: string, status: Status, detail: string }} Result
 * @typedef {{ number: number, body: string }} OpenIssue
 * @typedef {{ type: 'none' } | { type: 'create', body: string }
 *   | { type: 'update', number: number, body: string, comment: string | null }
 *   | { type: 'close', number: number, body: string, comment: string }} IssueAction
 */

const ICON = { ok: '✅', warn: '⚠️', fail: '❌' };
const MARKER = /<!-- source-health:([a-z0-9_,-]*) -->/;

/** @param {number} ms */
function age(ms) {
  const h = ms / 3_600_000;
  if (h < 1) return `${Math.max(0, Math.round(ms / 60_000))} min`;
  return h < 48 ? `${Math.round(h)} h` : `${Math.round(h / 24)} giorni`;
}

/**
 * Esito in base all'età dell'ultimo dato.
 * @param {number} timestamp @param {number} maxAgeMs @param {number} now
 * @returns {{ status: Status, detail: string }}
 */
export function freshness(timestamp, maxAgeMs, now) {
  if (!Number.isFinite(timestamp)) return { status: 'fail', detail: 'data del dato assente' };
  const old = now - timestamp;
  return old > maxAgeMs
    ? { status: 'fail', detail: `dati fermi da ${age(old)}` }
    : { status: 'ok', detail: `ultimo dato ${age(old)} fa` };
}

/**
 * Tile NASA: l'app chiede l'immagine corrente; se manca solo quella è un
 * ritardo di pubblicazione, se manca anche la precedente il layer è fermo.
 * @param {string | null} current errore del tile corrente (null = ok)
 * @param {string | null} previous errore del tile precedente (null = ok)
 * @returns {{ status: Status, detail: string }}
 */
export function tileStatus(current, previous) {
  if (current === null) return { status: 'ok', detail: 'immagine corrente disponibile' };
  if (previous === null) return { status: 'warn', detail: `immagine corrente in ritardo (${current})` };
  return { status: 'fail', detail: `nessuna immagine recente (${current})` };
}

/**
 * Campione distribuito su tutta la lista, uguale a ogni esecuzione.
 * @template T @param {readonly T[]} list @param {number} n @returns {T[]}
 */
export function sample(list, n) {
  if (list.length <= n) return [...list];
  return Array.from({ length: n }, (_, i) => list[Math.floor((i * list.length) / n)]);
}

/**
 * Webcam: molte camere sono spente in ogni momento, quindi la fonte è guasta
 * solo se non ne risponde nessuna; sotto un quarto è un avviso.
 * @param {ReadonlyArray<string | null>} errors errore per camera (null = ok)
 * @returns {{ status: Status, detail: string }}
 */
export function camStatus(errors) {
  const up = errors.filter((e) => e === null).length;
  const detail = `${up} webcam su ${errors.length} attive`;
  if (up === 0) return { status: 'fail', detail: `${detail} (${[...new Set(errors)].join(', ')})` };
  return { status: up < errors.length / 4 ? 'warn' : 'ok', detail };
}

/**
 * CelesTrak rifiuta a intermittenza gli indirizzi dei server cloud (visto dai
 * runner GitHub): da qui non si distingue un blocco da un guasto, quindi è un
 * avviso. Gli altri errori HTTP restano guasti.
 * @param {string} error
 * @returns {{ status: Status, detail: string }}
 */
export function celestrakUnreachable(error) {
  return ['connessione fallita', 'nessuna risposta', 'HTTP 403'].includes(error)
    ? { status: 'warn', detail: `non raggiungibile dal server del controllo (${error})` }
    : { status: 'fail', detail: error };
}

/** @param {readonly Result[]} results */
export function failedIds(results) {
  return results
    .filter((r) => r.status === 'fail')
    .map((r) => r.id)
    .sort();
}

/** @param {readonly Result[]} results @param {number} now */
export function renderReport(results, now) {
  const failed = failedIds(results);
  const order = { fail: 0, warn: 1, ok: 2 };
  const rows = [...results]
    .sort((a, b) => order[a.status] - order[b.status])
    .map((r) => `| ${ICON[r.status]} | ${r.name} | ${r.detail.replace(/\|/g, '/')} |`);
  return [
    failed.length > 0
      ? `**Fonti non funzionanti: ${failed.length} su ${results.length}.**`
      : `**Tutte le ${results.length} fonti funzionano.**`,
    '',
    '| | Fonte | Dettaglio |',
    '|---|---|---|',
    ...rows,
    '',
    `Ultimo controllo: ${new Date(now).toISOString().slice(0, 16).replace('T', ' ')} UTC`,
    `<!-- source-health:${failed.join(',')} -->`,
  ].join('\n');
}

/**
 * Una sola issue aperta alla volta; si commenta (e quindi si notifica) solo
 * quando cambia l'elenco delle fonti guaste.
 * @param {OpenIssue | null} open @param {readonly Result[]} results @param {number} now
 * @returns {IssueAction}
 */
export function decideIssue(open, results, now) {
  const failed = failedIds(results);
  const body = renderReport(results, now);
  if (!open) return failed.length > 0 ? { type: 'create', body } : { type: 'none' };
  if (failed.length === 0) {
    return { type: 'close', number: open.number, body, comment: 'Tutte le fonti sono tornate a funzionare.' };
  }
  const before = (MARKER.exec(open.body)?.[1] ?? '').split(',').filter(Boolean);
  /** @param {string} id */
  const name = (id) => results.find((r) => r.id === id)?.name ?? id;
  const broken = failed.filter((id) => !before.includes(id)).map(name);
  const fixed = before.filter((id) => !failed.includes(id)).map(name);
  const lines = [
    broken.length > 0 ? `❌ Non funzionano più: ${broken.join(', ')}` : '',
    fixed.length > 0 ? `✅ Tornate a posto: ${fixed.join(', ')}` : '',
  ].filter(Boolean);
  return {
    type: 'update',
    number: open.number,
    body,
    comment: lines.length > 0 ? lines.join('\n') : null,
  };
}
