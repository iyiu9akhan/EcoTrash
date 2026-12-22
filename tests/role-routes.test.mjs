import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_AUTHENTICATED_ROUTE,
  homeLabelForRole,
  homeRouteForRole,
  postAuthPath,
  resolveSafeNextPath,
} from '../src/lib/role-routes.ts';

test('each role lands on its canonical console', () => {
  assert.equal(homeRouteForRole('ADMIN'), '/admin');
  assert.equal(homeRouteForRole('OPERATOR'), '/operator');
  assert.equal(homeRouteForRole('CUSTOMER'), '/dashboard');
  assert.equal(homeRouteForRole(null), DEFAULT_AUTHENTICATED_ROUTE);
  assert.equal(homeRouteForRole(undefined), DEFAULT_AUTHENTICATED_ROUTE);
});

test('account-menu labels follow the role home', () => {
  assert.equal(homeLabelForRole('ADMIN'), 'Admin console');
  assert.equal(homeLabelForRole('OPERATOR'), 'Operator workspace');
  assert.equal(homeLabelForRole('CUSTOMER'), 'My dashboard');
  assert.equal(homeLabelForRole(null), 'Dashboard');
});

test('only same-origin absolute next paths are honoured', () => {
  assert.equal(resolveSafeNextPath('/dashboard/requests/new'), '/dashboard/requests/new');
  assert.equal(resolveSafeNextPath('/admin?tab=requests'), '/admin?tab=requests');

  for (const unsafe of [
    null,
    undefined,
    '',
    '   ',
    'dashboard',
    '//evil.example',
    '///evil.example',
    'https://evil.example',
    'http://evil.example',
    'javascript:alert(1)',
    '../admin',
  ]) {
    assert.equal(resolveSafeNextPath(unsafe), null, `expected ${String(unsafe)} to be rejected`);
  }
});

test('an explicit safe next wins over the role home', () => {
  assert.equal(postAuthPath('/dashboard/requests/new', 'ADMIN'), '/dashboard/requests/new');
  assert.equal(postAuthPath(null, 'ADMIN'), '/admin');
  assert.equal(postAuthPath(null, 'OPERATOR'), '/operator');
  assert.equal(postAuthPath(null, 'CUSTOMER'), '/dashboard');
  assert.equal(postAuthPath('//evil.example', 'ADMIN'), '/admin');
});
