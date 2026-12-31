import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { pageFromPath } from '@/lib/spaPages';

/** Aggiorna il titolo della scheda quando cambiano pagina o lingua. */
export default function PageTitle() {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const title = t(`meta.${pageFromPath(pathname)}.title`);
  useEffect(() => {
    document.title = title;
  }, [title]);
  return null;
}
