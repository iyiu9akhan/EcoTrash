import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isTheme,
  normalizeTheme,
  resolveTheme,
  THEME_INIT_SCRIPT,
  THEME_STORAGE_KEY,
} from '../src/lib/theme.ts';

test('only the three supported theme values are accepted', () => {
  assert.equal(isTheme('light'), true);
  assert.equal(isTheme('dark'), true);
  assert.equal(isTheme('system'), true);

  for (const value of [null, undefined, '', 'DARK', 'sepia', 0, {}]) {
    assert.equal(isTheme(value), false, `expected ${String(value)} to be rejected`);
  }
});

test('missing or unknown stored values fall back to the system preference', () => {
  assert.equal(normalizeTheme('dark'), 'dark');
  assert.equal(normalizeTheme(null), 'system');
  assert.equal(normalizeTheme('sepia'), 'system');
});

test('system resolves to the OS preference while an explicit choice wins', () => {
  assert.equal(resolveTheme('system', true), 'dark');
  assert.equal(resolveTheme('system', false), 'light');
  assert.equal(resolveTheme('light', true), 'light');
  assert.equal(resolveTheme('dark', false), 'dark');
});

test('the pre-paint script reads the shared storage key and applies the class', () => {
  assert.equal(THEME_STORAGE_KEY, 'ecotrash-theme');
  assert.match(THEME_INIT_SCRIPT, /ecotrash-theme/);
  assert.match(THEME_INIT_SCRIPT, /classList\.toggle\('dark'/);
  assert.match(THEME_INIT_SCRIPT, /prefers-color-scheme: dark/);
});
