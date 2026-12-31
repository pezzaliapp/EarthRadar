/**
 * Pagine interne dell'app (oltre alla Home), come in `App.tsx`.
 *
 * La build pubblica una copia di index.html per ognuna (es. `education.html`):
 * GitHub Pages la serve su /EarthRadar/education con stato 200. Senza, il
 * server risponde 404 e la pagina si apre solo grazie al redirect di 404.html,
 * che resta per gli indirizzi sconosciuti.
 */
export const SPA_PAGES = ['anomaly', 'education', 'radar-mode', 'about'] as const;

export type PageId = 'home' | (typeof SPA_PAGES)[number];

export interface PageMeta {
  title: string;
  description: string;
}

const SITE_URL = 'https://www.alessandropezzali.it/EarthRadar/';
const META_BLOCK = /<!--page-meta-->[\s\S]*?<!--\/page-meta-->/;

/** Pagina corrispondente al path del router (senza basename). */
export function pageFromPath(pathname: string): PageId {
  const slug = pathname.replace(/^\/+|\/+$/g, '');
  return SPA_PAGES.find((page) => page === slug) ?? 'home';
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Scrive titolo, descrizione e anteprima dei link di una pagina nel blocco
 * `<!--page-meta-->` dell'HTML. Avviene in build perché chi genera le
 * anteprime (WhatsApp, social) di solito non esegue JavaScript.
 */
export function withPageMeta(html: string, page: PageId, meta: PageMeta): string {
  if (!META_BLOCK.test(html)) throw new Error('blocco page-meta mancante in index.html');
  const title = escapeHtml(meta.title);
  const description = escapeHtml(meta.description);
  const url = page === 'home' ? SITE_URL : SITE_URL + page;
  const block = [
    '<!--page-meta-->',
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<link rel="canonical" href="${url}" />`,
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="EarthRadar" />',
    '<meta property="og:locale" content="it_IT" />',
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${SITE_URL}og-image.jpg" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta property="og:image:alt" content="EarthRadar: il globo terrestre visto dallo spazio" />',
    '<meta name="twitter:card" content="summary_large_image" />',
    '<!--/page-meta-->',
  ].join('\n    ');
  return html.replace(META_BLOCK, () => block);
}
