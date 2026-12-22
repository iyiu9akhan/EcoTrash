/**
 * Pure image-upload policy shared by the browser upload flow and its Node
 * test. No React, browser or environment imports: safe to run anywhere.
 * The API re-validates the declared MIME type and size for every purpose.
 */

export type ImageUploadPurpose =
  | 'WASTE_ITEM_IMAGE'
  | 'WASTE_CATEGORY_IMAGE'
  | 'CUSTOMER_PROFILE_IMAGE'
  | 'OPERATOR_PROFILE_IMAGE'
  | 'COLLECTION_PROOF_IMAGE';

export const IMAGE_UPLOAD_ACCEPT = 'image/jpeg,image/png,image/webp';

export const ALLOWED_IMAGE_MIME_TYPES: ReadonlySet<string> = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const IMAGE_MAX_BYTES: Readonly<Record<ImageUploadPurpose, number>> = {
  WASTE_ITEM_IMAGE: 5 * 1024 * 1024,
  WASTE_CATEGORY_IMAGE: 5 * 1024 * 1024,
  CUSTOMER_PROFILE_IMAGE: 2 * 1024 * 1024,
  OPERATOR_PROFILE_IMAGE: 2 * 1024 * 1024,
  COLLECTION_PROOF_IMAGE: 10 * 1024 * 1024,
};

const MAX_MB: Readonly<Record<ImageUploadPurpose, number>> = {
  WASTE_ITEM_IMAGE: 5,
  WASTE_CATEGORY_IMAGE: 5,
  CUSTOMER_PROFILE_IMAGE: 2,
  OPERATOR_PROFILE_IMAGE: 2,
  COLLECTION_PROOF_IMAGE: 10,
};

/**
 * Pre-check applied before an upload is staged or sent. Accepts any File-like
 * value so the same function runs in the browser and under node --test.
 */
export function validateImageFile(
  file: { type: string; size: number },
  purpose: ImageUploadPurpose,
): void {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    throw new Error('Choose a JPEG, PNG or WebP image.');
  }

  if (file.size > IMAGE_MAX_BYTES[purpose]) {
    throw new Error(`The image must be ${MAX_MB[purpose]} MB or smaller.`);
  }
}
