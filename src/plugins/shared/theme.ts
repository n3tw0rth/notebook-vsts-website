import { useEffect, useState } from 'preact/hooks';
import { THEME_EVENT, type Theme, readSiteTheme } from '../../lib/theme';

/** The site theme, kept in sync with the header toggle. 'light' until mounted, to match the server render. */
export function useSiteTheme(): Theme {
  const [theme, setTheme] = useState<Theme>('light');
  useEffect(() => {
    const sync = () => setTheme(readSiteTheme());
    sync();
    window.addEventListener(THEME_EVENT, sync);
    return () => window.removeEventListener(THEME_EVENT, sync);
  }, []);
  return theme;
}

/**
 * A plugin follows the site theme until the visitor flips the light/dark chips inside it.
 * Changing the site theme hands control back to the site.
 */
export function usePluginTheme() {
  const site = useSiteTheme();
  const [local, setLocal] = useState<Theme | null>(null);
  useEffect(() => setLocal(null), [site]);
  return {
    theme: local ?? site,
    rootClass: local ? `mochi mochi-${local}` : 'mochi mochi-auto',
    pick: setLocal,
  };
}
