import assert from 'node:assert/strict';
import test from 'node:test';
import { IMAGE_MAX_BYTES, validateImageFile } from '../src/lib/upload-policy.ts';

test('rejects unsupported MIME types before staging an upload', () => {
  for (const type of ['image/gif', 'text/plain', 'application/pdf', '']) {
    assert.throws(
      () => validateImageFile({ type, size: 100 }, 'WASTE_CATEGORY_IMAGE'),
      /JPEG, PNG or WebP/,
      `expected ${JSON.stringify(type)} to be rejected`,
    );
  }
});

test('rejects oversized files against the per-purpose limit', () => {
  assert.throws(
    () =>
      validateImageFile(
        { type: 'image/png', size: IMAGE_MAX_BYTES.WASTE_CATEGORY_IMAGE + 1 },
        'WASTE_CATEGORY_IMAGE',
      ),
    /5 MB/,
  );
  assert.throws(
    () =>
      validateImageFile(
        { type: 'image/png', size: IMAGE_MAX_BYTES.CUSTOMER_PROFILE_IMAGE + 1 },
        'CUSTOMER_PROFILE_IMAGE',
      ),
    /2 MB/,
  );
  assert.throws(
    () =>
      validateImageFile(
        { type: 'image/png', size: IMAGE_MAX_BYTES.COLLECTION_PROOF_IMAGE + 1 },
        'COLLECTION_PROOF_IMAGE',
      ),
    /10 MB/,
  );
});

test('accepts supported images at or under the limit', () => {
  for (const type of ['image/jpeg', 'image/png', 'image/webp']) {
    assert.doesNotThrow(() =>
      validateImageFile({ type, size: IMAGE_MAX_BYTES.WASTE_ITEM_IMAGE }, 'WASTE_ITEM_IMAGE'),
    );
  }
});
