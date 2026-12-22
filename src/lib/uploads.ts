import { API_ROUTES, apiFetch } from './api-client';
import { validateImageFile, type ImageUploadPurpose } from './upload-policy';

export { IMAGE_UPLOAD_ACCEPT, validateImageFile } from './upload-policy';
export type { ImageUploadPurpose } from './upload-policy';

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
  validateImageFile(file, purpose);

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
