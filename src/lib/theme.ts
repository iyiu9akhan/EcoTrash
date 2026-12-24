/**
 * Theme helpers shared by the server-rendered no-flicker script, the client
 * provider and the toggle. Kept free of React so they can be unit tested with
 * `node --test`.
 */

export const THEME_STORAGE_KEY = 'ecotrash-theme';

export const THEMES = ['light', 'dark', 'system'] as const;
export type Theme = (typeof THEMES)[number];
export type ResolvedTheme = 'light' | 'dark';

export function isTheme(value: unknown): value is Theme {
  return typeof value === 'string' && (THEMES as readonly string[]).includes(value);
}

/** Unknown or missing storage values fall back to the OS preference. */
export function normalizeTheme(value: unknown): Theme {
  return isTheme(value) ? value : 'system';
}

export function resolveTheme(theme: Theme, prefersDark: boolean): ResolvedTheme {
  if (theme === 'system') {
    return prefersDark ? 'dark' : 'light';
  }
  return theme;
}

/**
 * Runs before first paint (next/script `beforeInteractive`) so a stored dark
 * preference never flashes the light theme during hydration.
 */
export const THEME_INIT_SCRIPT = `(function () {
  try {
    var stored = window.localStorage.getItem('${THEME_STORAGE_KEY}');
    var theme = stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system';
    var dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    var root = document.documentElement;
    root.classList.toggle('dark', dark);
    root.style.colorScheme = dark ? 'dark' : 'light';
  } catch (error) {}
})();`;
