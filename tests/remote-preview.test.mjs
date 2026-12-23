import assert from 'node:assert/strict';
import test from 'node:test';
import { isRemoteReadOnlyPreviewFor } from '../src/lib/remote-preview-policy.ts';

test('localhost against a deployed API is a read-only preview', () => {
  assert.equal(
    isRemoteReadOnlyPreviewFor('localhost', 'https://ecotrash-server.vercel.app'),
    true,
  );
  assert.equal(
    isRemoteReadOnlyPreviewFor('127.0.0.1', 'https://ecotrash-server.vercel.app'),
    true,
  );
});

test('local API, deployed UI and malformed URLs are not read-only previews', () => {
  assert.equal(isRemoteReadOnlyPreviewFor('localhost', 'http://localhost:5000'), false);
  assert.equal(
    isRemoteReadOnlyPreviewFor('ecotrash-client.vercel.app', 'https://ecotrash-server.vercel.app'),
    false,
  );
  assert.equal(isRemoteReadOnlyPreviewFor('localhost', 'not-a-url'), false);
});
