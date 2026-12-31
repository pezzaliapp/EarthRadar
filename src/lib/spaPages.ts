/**
 * Pagine interne dell'app (oltre alla Home), come in `App.tsx`.
 *
 * La build pubblica una copia di index.html per ognuna (es. `education.html`):
 * GitHub Pages la serve su /EarthRadar/education con stato 200. Senza, il
 * server risponde 404 e la pagina si apre solo grazie al redirect di 404.html,
 * che resta per gli indirizzi sconosciuti.
 */
export const SPA_PAGES = ['anomaly', 'education', 'radar-mode', 'about'] as const;
