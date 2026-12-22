import assert from 'node:assert/strict';
import test from 'node:test';
import { notificationHref, unreadBadgeLabel } from '../src/lib/notification-links.ts';

const requestId = '64b7f0c2a1b2c3d4e5f60718';
const paymentId = '64b7f0c2a1b2c3d4e5f60719';

function notification(overrides = {}) {
  return {
    id: '1',
    type: 'REQUEST_SUBMITTED',
    title: 'Title',
    message: 'Message',
    isRead: false,
    readAt: null,
    collectionRequestId: null,
    paymentId: null,
    createdAt: '2026-12-23T00:00:00.000Z',
    updatedAt: '2026-12-23T00:00:00.000Z',
    ...overrides,
  };
}

test('builds role-appropriate links only from valid ObjectIds', () => {
  assert.equal(
    notificationHref(notification({ collectionRequestId: requestId }), 'ADMIN'),
    `/admin/requests/${requestId}`,
  );
  assert.equal(
    notificationHref(notification({ collectionRequestId: requestId }), 'OPERATOR'),
    `/operator/requests/${requestId}`,
  );
  assert.equal(
    notificationHref(notification({ collectionRequestId: requestId }), 'CUSTOMER'),
    `/dashboard/requests/${requestId}`,
  );
  assert.equal(
    notificationHref(notification({ paymentId }), 'CUSTOMER'),
    `/dashboard/payments/${paymentId}`,
  );
});

test('never emits a malformed or double-slash path', () => {
  for (const value of [null, '', '   ', 'items', '//api/v1/assistant/chat', '../api']) {
    const href = notificationHref(
      notification({ collectionRequestId: value, paymentId: value }),
      'ADMIN',
    );
    assert.equal(href, null);
  }

  assert.equal(notificationHref(notification({ collectionRequestId: requestId }), null), null);
});

test('unread badge stays exact instead of capping at 9+', () => {
  assert.equal(unreadBadgeLabel(0), '');
  assert.equal(unreadBadgeLabel(3), '3');
  assert.equal(unreadBadgeLabel(12), '12');
  assert.equal(unreadBadgeLabel(150), '99+');
});
