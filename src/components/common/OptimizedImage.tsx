'use client';

import { useState } from 'react';
import Image, { type ImageProps } from 'next/image';
import { ImageOff } from 'lucide-react';

const STORAGE_PUBLIC_PATH = '/storage/v1/object/public/';

/** Storage transformations are unavailable; rewrite to configured storage CDN when set. */
export function supabaseImageUrl(src: string) {
  const cdnUrl = process.env.NEXT_PUBLIC_STORAGE_CDN_URL?.replace(/\/$/, '');
  if (!cdnUrl || !src.includes(STORAGE_PUBLIC_PATH)) return src;

  try {
    const source = new URL(src);
    const storagePathIndex = source.pathname.indexOf(STORAGE_PUBLIC_PATH);
    if (storagePathIndex === -1) return src;
    return `${cdnUrl}${source.pathname.slice(storagePathIndex)}${source.search}`;
  } catch {
    return src;
  }
}

export function normalizeImageSrc(rawSrc?: string | null): string {
  const trimmed = String(rawSrc ?? '').trim();
  if (!trimmed) return '';

  let candidate = trimmed;
  if (candidate.startsWith('//')) {
    candidate = `https:${candidate}`;
  } else if (
    !candidate.startsWith('/') &&
    !candidate.startsWith('http://') &&
    !candidate.startsWith('https://') &&
    !candidate.startsWith('data:') &&
    !candidate.startsWith('blob:')
  ) {
    candidate = `/${candidate}`;
  }

  // Convert Google Drive share links into direct image URLs.
  if (candidate.includes('drive.google.com')) {
    const fileMatch = candidate.match(/\/file\/d\/([^/?#]+)/);
    if (fileMatch?.[1]) {
      return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileMatch[1])}&sz=w1200`;
    }
    try {
      const parsed = new URL(candidate);
      const id = parsed.searchParams.get('id');
      if (id) {
        return `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w1200`;
      }
    } catch {
      // Keep candidate if URL parsing fails.
    }
  }

  return supabaseImageUrl(candidate);
}

type OptimizedImageProps = Omit<ImageProps, 'src'> & {
  src: string;
  alt: string;
};

export default function OptimizedImage({
  src,
  width,
  height,
  fill,
  unoptimized,
  loading = 'eager',
  decoding = 'async',
  referrerPolicy = 'no-referrer',
  alt,
  className,
  style,
  onError,
  ...props
}: OptimizedImageProps) {
  const imageSrc = normalizeImageSrc(src);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const isBroken = !imageSrc || failedSrc === imageSrc;

  if (isBroken) {
    return (
      <div
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        className={`flex items-center justify-center bg-fn-dark/80 text-fn-muted/60 ${className ?? ''}`}
        style={fill ? { position: 'absolute', inset: 0, ...style } : style}
      >
        <ImageOff size={18} />
      </div>
    );
  }

  const shouldBypassOptimization =
    unoptimized ||
    imageSrc.endsWith('.svg') ||
    imageSrc.startsWith('blob:') ||
    imageSrc.startsWith('data:');

  const dimensionProps = fill
    ? { fill: true as const }
    : { width: width ?? 320, height: height ?? 240 };

  return (
    <Image
      {...props}
      {...dimensionProps}
      src={imageSrc}
      alt={alt}
      className={className}
      style={style}
      loading={loading}
      decoding={decoding}
      referrerPolicy={referrerPolicy}
      unoptimized={shouldBypassOptimization}
      onError={(event) => {
        onError?.(event);
        setFailedSrc(imageSrc);
      }}
    />
  );
}
