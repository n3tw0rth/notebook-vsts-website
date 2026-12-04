// Site theme: a class on <html> (sw-light / sw-dark). The header toggle changes it and
// fires THEME_EVENT on window so the plugin demos can follow.

export type Theme = 'light' | 'dark';

export const THEME_KEY = 'sw-theme';
export const THEME_EVENT = 'sw-theme';

export function readSiteTheme(): Theme {
  return document.documentElement.classList.contains('sw-dark') ? 'dark' : 'light';
}
