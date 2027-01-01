'use client';

import { useState } from 'react';
import { adminGetSettings, adminUploadLogo, resolveAssetUrl, type SiteSettings } from '@/lib/api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { BusinessSettingsForm } from '@/components/admin/BusinessSettingsForm';
import { Button } from '@/components/ui/Button';
import { PageHeader, SectionCard } from '@/components/ui/Card';
import { StateBanner } from '@/components/ui/StateBanner';

const LOGO_TYPES: Array<{ id: keyof Pick<SiteSettings, 'headerLogo' | 'footerLogo' | 'favicon'>; label: string; desc: string; size: string }> = [
  { id: 'headerLogo', label: 'Main Header Logo', desc: 'Displayed in top navigation', size: '500x150px PNG/WebP' },
  { id: 'footerLogo', label: 'Footer Logo', desc: 'Displayed in public footer', size: '500x150px PNG/WebP' },
  { id: 'favicon', label: 'Favicon', desc: 'Browser tab icon', size: '32x32px or 64x64px PNG/WebP' },
];

export default function AdminSettingsPage() {
  const { token } = useAdminAuth();
  const [uploading, setUploading] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  const { data: settings, loading, error, reload } = useAsyncResource(
    () => adminGetSettings(token || '').then((res) => res.data),
    {} as SiteSettings,
    [token],
    Boolean(token),
  );

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>, type: string) => {
    const file = event.target.files?.[0];
    if (!file || !token) return;
    setUploading(type);
    setNotice(null);
    try {
      await adminUploadLogo(token, type, file);
      setNotice({ tone: 'success', message: `${type} uploaded successfully.` });
      reload();
    } catch (err: unknown) {
      setNotice({ tone: 'error', message: err instanceof Error ? err.message : 'Upload failed.' });
    } finally {
      setUploading(null);
      event.target.value = '';
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Site Settings" />

      {error && <StateBanner tone="error" message={error} onRetry={reload} />}
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={() => setNotice(null)} />}

      {loading ? <StateBanner tone="loading" message="Loading settings..." /> : (
        <>
          <BusinessSettingsForm token={token} initial={settings} onSaved={reload} />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {LOGO_TYPES.map((item) => (
              <SectionCard key={item.id} className="flex flex-col items-center text-center gap-2.5">
                <h2 className="text-sm font-bold text-[var(--brand-text)]">{item.label}</h2>
                <div className="w-full h-20 rounded-lg border border-dashed border-[var(--brand-border)] bg-[var(--brand-surface-subtle)] flex items-center justify-center p-2.5">
                  {settings[item.id] ? (
                    <img src={resolveAssetUrl(settings[item.id] || '')} alt={item.label} className="max-h-full max-w-full object-contain" />
                  ) : (
                    <span className="text-xs text-[var(--brand-muted)]">No image</span>
                  )}
                </div>
                <p className="text-[11px] font-semibold text-[var(--brand-muted)]">{item.size}</p>
                <input type="file" id={`upload-${item.id}`} accept="image/*" className="hidden" onChange={(e) => handleUpload(e, item.id)} />
                <Button size="sm" variant="outline" loading={uploading === item.id} onClick={() => document.getElementById(`upload-${item.id}`)?.click()}>
                  {settings[item.id] ? 'Change' : 'Upload'}
                </Button>
              </SectionCard>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
