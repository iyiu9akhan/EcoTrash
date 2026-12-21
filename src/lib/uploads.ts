import { API_ROUTES, apiFetch } from './api-client';

export type ImageUploadPurpose =
  | 'WASTE_ITEM_IMAGE'
  | 'WASTE_CATEGORY_IMAGE'
  | 'CUSTOMER_PROFILE_IMAGE'
  | 'OPERATOR_PROFILE_IMAGE'
  | 'COLLECTION_PROOF_IMAGE';

export const IMAGE_UPLOAD_ACCEPT = 'image/jpeg,image/png,image/webp';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const MAX_BYTES: Record<ImageUploadPurpose, number> = {
  WASTE_ITEM_IMAGE: 5 * 1024 * 1024,
  WASTE_CATEGORY_IMAGE: 5 * 1024 * 1024,
  CUSTOMER_PROFILE_IMAGE: 2 * 1024 * 1024,
  OPERATOR_PROFILE_IMAGE: 2 * 1024 * 1024,
  COLLECTION_PROOF_IMAGE: 10 * 1024 * 1024,
};

const MAX_MB: Record<ImageUploadPurpose, number> = {
  WASTE_ITEM_IMAGE: 5,
  WASTE_CATEGORY_IMAGE: 5,
  CUSTOMER_PROFILE_IMAGE: 2,
  OPERATOR_PROFILE_IMAGE: 2,
  COLLECTION_PROOF_IMAGE: 10,
};

interface UploadSignature {
  intentId: string;
  purpose: ImageUploadPurpose;
  cloudName: string;
  apiKey: string;
  uploadUrl: string;
  timestamp: number;
  signature: string;
  folder: string;
  assetId: string;
  publicId: string;
  allowedFormats: string[];
  maxFileSize: number;
  expiresAt: string;
  uploadParams: Record<string, string>;
}

interface CloudinaryUploadResponse {
  public_id?: unknown;
  secure_url?: unknown;
  error?: { message?: unknown };
}

export interface UploadedImage {
  publicId: string;
  secureUrl: string;
}

/**
 * Runs the server-authorized Cloudinary flow: sign with the EcoTrash API,
 * upload the bytes directly to Cloudinary, then ask the API to verify and
 * claim the asset. The API secret never reaches this code.
 */
export async function uploadImage(
  file: File,
  purpose: ImageUploadPurpose,
  options: { targetId?: string } = {},
): Promise<UploadedImage> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error('Choose a JPEG, PNG or WebP image.');
  }

  if (file.size > MAX_BYTES[purpose]) {
    throw new Error(`The image must be ${MAX_MB[purpose]} MB or smaller.`);
  }

  const { upload } = await apiFetch<{ upload: UploadSignature }>(API_ROUTES.uploadSignature, {
    method: 'POST',
    body: JSON.stringify({
      purpose,
      mimeType: file.type,
      sizeBytes: file.size,
      ...(options.targetId ? { targetId: options.targetId } : {}),
    }),
  });

  const body = new FormData();
  body.append('file', file);
  for (const [key, value] of Object.entries(upload.uploadParams)) {
    body.append(key, value);
  }
  body.append('api_key', upload.apiKey);
  body.append('signature', upload.signature);

  const response = await fetch(upload.uploadUrl, { method: 'POST', body });
  const result = (await response.json().catch(() => null)) as CloudinaryUploadResponse | null;

  if (!response.ok) {
    throw new Error(
      typeof result?.error?.message === 'string'
        ? result.error.message
        : 'The image could not be uploaded. Try again.',
    );
  }

  const completed = await apiFetch<{ asset: UploadedImage }>(API_ROUTES.uploadComplete, {
    method: 'POST',
    body: JSON.stringify({ publicId: upload.publicId }),
  });

  return completed.asset;
}
