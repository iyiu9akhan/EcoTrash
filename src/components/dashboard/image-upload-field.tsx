'use client';

import Image from 'next/image';
import { Loader2, Trash2, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { Button } from '@/components/ui/button';
import { IMAGE_UPLOAD_ACCEPT, uploadImage, type ImageUploadPurpose } from '@/lib/uploads';

export interface UploadedImageValue {
  publicId: string;
  url: string;
}

interface ImageUploadFieldProps {
  id: string;
  purpose: ImageUploadPurpose;
  /** Collection request the uploaded asset belongs to, when the API needs it. */
  targetId?: string;
  value?: UploadedImageValue | null | undefined;
  /** `null` means the image was explicitly removed, `undefined` means untouched. */
  onChange: (value: UploadedImageValue | null | undefined) => void;
  disabled?: boolean;
  hint?: string;
}

/**
 * File trigger for the signed Cloudinary flow. The file input stays hidden;
 * the visible buttons carry the pointer/disabled cursors.
 */
export function ImageUploadField({
  id,
  purpose,
  targetId,
  value,
  onChange,
  disabled = false,
  hint,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isBusy = disabled || isUploading;

  async function handleFile(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    setError(null);
    setIsUploading(true);
    try {
      const uploaded = await uploadImage(
        file,
        purpose,
        targetId ? { targetId } : {},
      );
      onChange({ publicId: uploaded.publicId, url: uploaded.secureUrl });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The image could not be uploaded.');
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div className="grid gap-2">
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={IMAGE_UPLOAD_ACCEPT}
        className="sr-only"
        onChange={(event) => void handleFile(event)}
        disabled={isBusy}
      />

      <div className="flex flex-wrap items-center gap-3">
        {value ? (
          <Image
            src={value.url}
            alt=""
            width={56}
            height={56}
            unoptimized
            className="size-14 rounded-lg border border-border/70 object-cover"
          />
        ) : (
          <span className="grid size-14 place-items-center rounded-lg border border-dashed border-border text-muted-foreground">
            <Upload className="size-4" aria-hidden="true" />
          </span>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => inputRef.current?.click()}
            disabled={isBusy}
          >
            {isUploading ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <Upload aria-hidden="true" />
            )}
            {isUploading ? 'Uploading…' : value ? 'Replace image' : 'Upload image'}
          </Button>
          {value ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onChange(null)}
              disabled={isBusy}
            >
              <Trash2 aria-hidden="true" />
              Remove
            </Button>
          ) : null}
        </div>
      </div>

      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
    </div>
  );
}
