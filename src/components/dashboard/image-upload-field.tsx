'use client';

import Image from 'next/image';
import { Loader2, Trash2, Upload } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Button } from '@/components/ui/button';
import { IMAGE_UPLOAD_ACCEPT, uploadImage, validateImageFile, type ImageUploadPurpose } from '@/lib/uploads';

export interface UploadedImageValue {
  publicId: string;
  url: string;
  /** Present while a selected file is staged locally and not uploaded yet. */
  file?: File;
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
  /**
   * Stage the selected file as a local object-URL preview instead of uploading
   * immediately. The owner uploads and persists it when its form is saved.
   */
  deferUpload?: boolean;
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
  deferUpload = false,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const draftUrlRef = useRef<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isBusy = disabled || isUploading;

  // A staged object URL is only a preview; release it when the value is
  // replaced by a persisted image or when the field unmounts.
  useEffect(() => {
    if (!value?.file && draftUrlRef.current) {
      URL.revokeObjectURL(draftUrlRef.current);
      draftUrlRef.current = null;
    }
  }, [value]);

  useEffect(
    () => () => {
      if (draftUrlRef.current) {
        URL.revokeObjectURL(draftUrlRef.current);
        draftUrlRef.current = null;
      }
    },
    [],
  );

  async function handleFile(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    setError(null);

    try {
      validateImageFile(file, purpose);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Choose a supported image.');
      return;
    }

    if (deferUpload) {
      if (draftUrlRef.current) {
        URL.revokeObjectURL(draftUrlRef.current);
      }
      const url = URL.createObjectURL(file);
      draftUrlRef.current = url;
      onChange({ publicId: '', url, file });
      return;
    }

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
    <div className="grid gap-2" aria-busy={isUploading}>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={IMAGE_UPLOAD_ACCEPT}
        aria-label="Choose an image file"
        className="sr-only"
        onChange={(event) => void handleFile(event)}
        disabled={isBusy}
      />

      <div className="flex flex-wrap items-center gap-3">
        {value ? (
          <span className="relative inline-flex">
            <Image
              src={value.url}
              alt=""
              width={56}
              height={56}
              unoptimized
              className="size-14 rounded-lg border border-border/70 object-cover"
            />
            {isUploading ? (
              <span className="absolute inset-0 grid place-items-center rounded-lg bg-foreground/40">
                <Loader2
                  className="size-4 animate-spin text-primary-foreground motion-reduce:animate-none"
                  aria-hidden="true"
                />
              </span>
            ) : null}
          </span>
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
              <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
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
              onClick={() => {
                if (draftUrlRef.current) {
                  URL.revokeObjectURL(draftUrlRef.current);
                  draftUrlRef.current = null;
                }
                onChange(null);
              }}
              disabled={isBusy}
            >
              <Trash2 aria-hidden="true" />
              Remove
            </Button>
          ) : null}
        </div>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {isUploading ? 'Uploading image, please wait…' : ''}
      </span>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      {deferUpload && value?.file ? (
        <p className="text-xs text-muted-foreground">
          Preview only · the image uploads when you save.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
