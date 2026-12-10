'use client';

import { useRef, useState } from 'react';
import { adminUploadFile, resolveAssetUrl } from '@/lib/api';
import { Button } from './Button';

export interface ImageUploadFieldProps {
  label: string;
  token: string;
  value: string;
  onChange: (url: string, publicId?: string) => void;
  onError: (message: string) => void;
  endpoint?: string;
  alt?: string;
}

/** Shared admin image uploader with live preview and remove action. */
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
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !token) return;
    setUploading(true);
    try {
      const res = await adminUploadFile(token, file, endpoint);
      if (res.success && res.data.url) {
        onChange(res.data.url, res.data.public_id);
      }
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
      <p className="text-xs font-bold text-blue-900 uppercase tracking-wider">{label}</p>
      {value && (
        <img src={resolveAssetUrl(value)} alt={alt} className="w-full max-h-40 object-cover rounded-lg border border-slate-200" />
      )}
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
      <Button variant="secondary" size="sm" className="w-full" loading={uploading} onClick={() => inputRef.current?.click()}>
        {value ? 'Change Image' : 'Upload Image'}
      </Button>
      {value && (
        <Button variant="danger" size="sm" className="w-full" onClick={() => onChange('', '')}>
          Remove Image
        </Button>
      )}
    </div>
  );
}
