'use client';

import { useEffect, useRef, useState } from 'react';
import { MEDIA_LIMITS, type GalleryImageDto, type MediaTarget } from '@servicedunia/contracts';
import { adminCleanupMedia, adminUploadMedia, resolveAssetUrl } from '@/lib/api';
import { AppApiError } from '@/lib/http-client';
import { validateImageFile } from '@/lib/media';
import { Button } from './Button';

function reindex(items: GalleryImageDto[]): GalleryImageDto[] {
  return items.map((item, idx) => ({ ...item, order: idx }));
}

/** Shared admin gallery manager supporting upload, reorder, accessible alt text, and removal. */
export function GalleryManagerField({
  label,
  token,
  target,
  images,
  onChange,
  onError,
  filenameHint = '',
  defaultAlt = '',
  maxItems = MEDIA_LIMITS.MAX_GALLERY_IMAGES,
  disabled = false,
}: {
  label: string;
  token: string;
  target: MediaTarget;
  images: GalleryImageDto[];
  onChange: (next: GalleryImageDto[]) => void;
  onError: (message: string) => void;
  filenameHint?: string;
  defaultAlt?: string;
  maxItems?: number;
  disabled?: boolean;
}) {
  const [uploading, setUploading] = useState(false);
  const [localError, setLocalError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const sessionUploadsRef = useRef<Set<string>>(new Set());
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (!files.length || !token || disabled) return;
    setLocalError('');
    const remaining = maxItems - images.length;
    if (remaining <= 0) {
      const msg = `Maximum ${maxItems} images allowed.`;
      setLocalError(msg);
      onError(msg);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setUploading(true);
    let next = [...images];
    try {
      for (const file of files.slice(0, remaining)) {
        if (controller.signal.aborted) break;
        const err = validateImageFile(file);
        if (err) { setLocalError(err); onError(err); continue; }
        const res = await adminUploadMedia(token, file, target, filenameHint || file.name, controller.signal);
        if (!res.success || !res.data.url) continue;
        sessionUploadsRef.current.add(res.data.public_id);
        const rawAlt = defaultAlt || filenameHint || file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
        const alt = (rawAlt.trim() || 'ServiceDunia repair service photo').slice(0, MEDIA_LIMITS.ALT_MAX);
        const { width, height } = res.data;
        next = reindex([
          ...next,
          { public_id: res.data.public_id, secure_url: res.data.url, alt, order: next.length, ...(width ? { width } : {}), ...(height ? { height } : {}) },
        ]);
      }
      if (next.length !== images.length) onChange(next);
    } catch (err: unknown) {
      if (!(err instanceof AppApiError && err.isCancelled)) {
        const msg = err instanceof Error ? err.message : 'Image upload failed.';
        setLocalError(msg);
        onError(msg);
      }
    } finally {
      abortRef.current = null;
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= images.length) return;
    const copy = [...images];
    [copy[idx], copy[swapIdx]] = [copy[swapIdx], copy[idx]];
    onChange(reindex(copy));
  };

  const removeItem = (idx: number) => {
    const targetItem = images[idx];
    onChange(reindex(images.filter((_, i) => i !== idx)));
    if (targetItem?.public_id && sessionUploadsRef.current.has(targetItem.public_id) && token) {
      sessionUploadsRef.current.delete(targetItem.public_id);
      adminCleanupMedia(token, targetItem.public_id).catch(() => {});
    }
  };

  return (
    <div className="bg-slate-50 p-4 rounded-xl border border-[var(--brand-border)] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-[var(--brand-primary)] uppercase tracking-wider">{label} ({images.length}/{maxItems})</p>
        <input ref={inputRef} type="file" multiple accept=".jpg,.jpeg,.png,.webp,.ico,image/jpeg,image/png,image/webp,image/x-icon" className="hidden" onChange={handleUpload} />
        <div className="flex items-center gap-2">
          {uploading && <Button type="button" variant="ghost" size="sm" onClick={() => abortRef.current?.abort()}>Cancel Upload</Button>}
          <Button type="button" variant="secondary" size="sm" loading={uploading} disabled={disabled || images.length >= maxItems} onClick={() => inputRef.current?.click()}>+ Upload Image</Button>
        </div>
      </div>
      {localError && <p role="alert" className="text-xs font-semibold text-[var(--brand-error)]">{localError}</p>}
      {images.length === 0 ? (
        <p className="text-xs text-slate-500">No images uploaded. Public view uses a clean text-first layout.</p>
      ) : (
        <ul className="space-y-2.5">
          {images.map((img, idx) => (
            <li key={`${img.secure_url}-${idx}`} className="bg-white border border-slate-200 rounded-lg p-3 space-y-2">
              <div className="flex items-center gap-3">
                <img src={resolveAssetUrl(img.secure_url)} alt={img.alt} className="w-20 h-14 object-cover rounded border border-slate-200 shrink-0" />
                <label className="min-w-0 flex-1 block text-[11px] font-semibold text-slate-600">
                  #{idx + 1} Alt Text (Required)
                  <input
                    type="text" required disabled={disabled} maxLength={MEDIA_LIMITS.ALT_MAX} value={img.alt}
                    onChange={(e) => onChange(images.map((item, i) => (i === idx ? { ...item, alt: e.target.value } : item)))}
                    placeholder="Describe the device, repair, or Macherla workshop view"
                    className="mt-1 w-full min-h-[38px] px-2.5 py-1.5 rounded-md border border-slate-300 text-xs text-slate-900"
                  />
                </label>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button type="button" size="sm" variant="ghost" disabled={disabled || idx === 0} onClick={() => moveItem(idx, -1)}>Move Up</Button>
                <Button type="button" size="sm" variant="ghost" disabled={disabled || idx === images.length - 1} onClick={() => moveItem(idx, 1)}>Move Down</Button>
                <Button type="button" size="sm" variant="danger" disabled={disabled} onClick={() => removeItem(idx)}>Remove</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
