'use client';

import { useState } from 'react';
import { adminUploadLogo, resolveAssetUrl, type SiteSettings } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { StateBanner } from '@/components/ui/StateBanner';

const LOGO_TYPES: Array<{
  id: keyof Pick<SiteSettings, 'headerLogo' | 'footerLogo' | 'favicon'>;
  label: string;
  size: string;
}> = [
  { id: 'headerLogo', label: 'Main Header Logo', size: '500×150px PNG/WebP' },
  { id: 'footerLogo', label: 'Footer Logo', size: '500×150px PNG/WebP' },
  { id: 'favicon', label: 'Favicon', size: '32×32 or 64×64 PNG/WebP' },
];

export function LogoUploadFields({
  token,
  settings,
  onUploaded,
}: {
  token: string | null;
  settings: SiteSettings;
  onUploaded: () => void;
}) {
  const [uploading, setUploading] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>, type: string) => {
    const file = event.target.files?.[0];
    if (!file || !token) return;
    setUploading(type);
    setNotice(null);
    try {
      await adminUploadLogo(token, type, file);
      setNotice({ tone: 'success', message: `${type} uploaded successfully.` });
      onUploaded();
    } catch (err: unknown) {
      setNotice({ tone: 'error', message: err instanceof Error ? err.message : 'Upload failed.' });
    } finally {
      setUploading(null);
      event.target.value = '';
    }
  };

  return (
    <div className="space-y-3">
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={() => setNotice(null)} />}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {LOGO_TYPES.map((item) => (
          <div key={item.id} className="border border-[var(--brand-border)] rounded-xl p-3 flex flex-col items-center text-center gap-2 bg-[var(--brand-surface-subtle)]">
            <p className="text-xs font-bold text-[var(--brand-text)]">{item.label}</p>
            <div className="w-full h-16 rounded-lg border border-dashed border-[var(--brand-border-strong)] bg-[var(--brand-surface)] flex items-center justify-center p-2">
              {settings[item.id] ? (
                <img src={resolveAssetUrl(settings[item.id] || '')} alt={item.label} className="max-h-full max-w-full object-contain" />
              ) : (
                <span className="text-xs text-[var(--brand-muted)]">Using default asset</span>
              )}
            </div>
            <p className="text-[11px] font-medium text-[var(--brand-muted)]">{item.size}</p>
            <input type="file" id={`upload-${item.id}`} accept="image/*" className="hidden" onChange={(e) => handleUpload(e, item.id)} />
            <Button size="sm" variant="outline" loading={uploading === item.id} onClick={() => document.getElementById(`upload-${item.id}`)?.click()}>
              {settings[item.id] ? 'Replace' : 'Upload'}
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
