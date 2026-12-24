import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_AUTHENTICATED_ROUTE,
  homeLabelForRole,
  homeRouteForRole,
  postAuthPath,
  resolveSafeNextPath,
} from '../src/lib/role-routes.ts';
import { isProtectedWorkspacePath } from '../src/lib/route-gate.ts';

test('each role lands on its canonical console', () => {
  assert.equal(homeRouteForRole('ADMIN'), '/admin/dashboard');
  assert.equal(homeRouteForRole('OPERATOR'), '/operator/dashboard');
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
    '/\\evil.example',
    '/dashboard\\..\\admin',
  ]) {
    assert.equal(resolveSafeNextPath(unsafe), null, `expected ${String(unsafe)} to be rejected`);
  }
});

test('the workspace gate matches only protected prefixes', () => {
  for (const path of ['/admin', '/admin/requests', '/operator/requests/1', '/dashboard', '/dashboard/payments/return']) {
    assert.equal(isProtectedWorkspacePath(path), true, `expected ${path} to be gated`);
  }

  for (const path of ['/', '/sign-in', '/auth/continue', '/administrator', '/dashboardish', '/operators']) {
    assert.equal(isProtectedWorkspacePath(path), false, `expected ${path} to stay public`);
  }
});

test('an explicit safe next wins over the role home', () => {
  assert.equal(postAuthPath('/dashboard/request-pickup', 'ADMIN'), '/dashboard/request-pickup');
  assert.equal(postAuthPath(null, 'ADMIN'), '/admin/dashboard');
  assert.equal(postAuthPath(null, 'OPERATOR'), '/operator/dashboard');
  assert.equal(postAuthPath(null, 'CUSTOMER'), '/dashboard');
  assert.equal(postAuthPath('//evil.example', 'ADMIN'), '/admin/dashboard');
});
