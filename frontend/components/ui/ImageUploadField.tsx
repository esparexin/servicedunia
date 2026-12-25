'use client';

import { useRef, useState } from 'react';
import { adminUploadFile, resolveAssetUrl } from '@/lib/api';
import { Button } from './Button';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/x-icon',
  'image/vnd.microsoft.icon',
]);

export interface ImageUploadFieldProps {
  label: string;
  token: string;
  value: string;
  onChange: (url: string, publicId?: string) => void;
  onError: (message: string) => void;
  endpoint?: string;
  alt?: string;
}

/** Shared admin image uploader with client-side size/format guard, live preview, and remove action. */
export function ImageUploadField({
  label,
  token,
  value,
  onChange,
  onError,
  endpoint = '/admin/blog/upload',
  alt = 'Uploaded preview',
}: ImageUploadFieldProps) {
  const [uploading, setUploading] = useState(false);
  const [localError, setLocalError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !token) return;
    setLocalError('');

    if (file.size > MAX_UPLOAD_BYTES) {
      const msg = 'Image exceeds the 5 MB limit. Choose a smaller JPG, PNG, WebP, or ICO file.';
      setLocalError(msg);
      onError(msg);
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    if (file.type && !ALLOWED_IMAGE_TYPES.has(file.type)) {
      const msg = 'Unsupported image format. Allowed: JPEG, PNG, WebP, ICO.';
      setLocalError(msg);
      onError(msg);
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    setUploading(true);
    try {
      const res = await adminUploadFile(token, file, endpoint);
      if (res.success && res.data.url) {
        onChange(res.data.url, res.data.public_id);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Image upload failed.';
      setLocalError(msg);
      onError(msg);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="bg-slate-50 p-4 rounded-xl border border-[var(--brand-border)] space-y-3">
      <p className="text-xs font-bold text-[var(--brand-primary)] uppercase tracking-wider">{label}</p>
      {value && (
        <img src={resolveAssetUrl(value)} alt={alt} className="w-full max-h-40 object-cover rounded-lg border border-slate-200" />
      )}
      <input ref={inputRef} type="file" accept=".jpg,.jpeg,.png,.webp,.ico,image/jpeg,image/png,image/webp,image/x-icon" className="hidden" onChange={handleFileChange} />
      {localError && <p role="alert" className="text-xs font-semibold text-[var(--brand-error)]">{localError}</p>}
      <Button variant="secondary" size="sm" className="w-full" loading={uploading} onClick={() => inputRef.current?.click()}>
        {value ? 'Change Image' : 'Upload Image'}
      </Button>
      {value && (
        <Button variant="danger" size="sm" className="w-full" onClick={() => { setLocalError(''); onChange('', ''); }}>
          Remove Image
        </Button>
      )}
    </div>
  );
}
