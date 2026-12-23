'use client';

import Image from 'next/image';
import { useState } from 'react';
import { cn } from '@/lib/utils';

interface CategoryImageProps {
  src?: string | null;
  alt?: string;
  className?: string;
  sizes?: string;
}

/**
 * Only sources Next Image can render safely: an absolute http(s) URL or a
 * root-relative local asset. Anything else (empty, protocol-relative or
 * malformed) falls back without firing a request.
 */
function isRenderableImageSrc(src: string | null | undefined): src is string {
  if (!src) {
    return false;
  }
  const value = src.trim();
  if (value.startsWith('/')) {
    return !value.startsWith('//');
  }
  return /^https?:\/\//i.test(value);
}

/**
 * Category thumbnail with an illustrated leaf fallback. A custom-uploaded
 * Cloudinary image renders when present; a missing or broken URL never shows
 * the browser's broken-image icon.
 */
export function CategoryImage({
  src,
  alt = '',
  className,
  sizes = '96px',
}: CategoryImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = isRenderableImageSrc(src) && failedSrc !== src;

  return (
    <span
      className={cn(
        'relative grid shrink-0 place-items-center overflow-hidden rounded-lg border border-border/70 bg-secondary text-secondary-foreground',
        className,
      )}
    >
      {showImage && src ? (
        <Image
          src={src}
          alt={alt}
          fill
          unoptimized
          sizes={sizes}
          className="object-cover"
          onError={() => setFailedSrc(src ?? null)}
        />
      ) : (
        <CategoryImageFallback />
      )}
    </span>
  );
}

/** Self-contained illustrated placeholder; no external asset is required. */
function CategoryImageFallback() {
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
      className="size-full"
    >
      <rect width="48" height="48" fill="var(--secondary)" />
      <circle cx="38" cy="10" r="4" fill="var(--chart-3)" opacity="0.55" />
      <path
        d="M24 39c-8.2-3.6-12.5-9.4-12.5-16.6 0-4.5 2.3-8.3 6.1-10.8.5 5.6 3 9.7 7.7 12.6-1.7-4.3-.8-8.4 2.2-11.7 4.5 3 7 7.6 7 13 0 6.2-3.7 11-10.5 13.5Z"
        fill="var(--chart-1)"
        opacity="0.85"
      />
      <path
        d="M24 38V24"
        stroke="var(--card)"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.8"
      />
      <path
        d="M24 30c-2.6-2.6-4-5.4-4.2-8.4 3.2.7 5.6 2.6 7.2 5.6"
        fill="none"
        stroke="var(--card)"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.8"
      />
    </svg>
  );
}
