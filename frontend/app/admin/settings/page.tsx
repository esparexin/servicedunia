'use client';

import { useState } from 'react';
import { adminGetSettings, adminUploadLogo, resolveAssetUrl, type SiteSettings } from '@/lib/api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { BusinessSettingsForm } from '@/components/admin/BusinessSettingsForm';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Site Settings</h1>
        <p className="text-slate-600 text-sm">Manage business profile, brand logos, Maps, and search verification tags.</p>
      </div>

      {error && <StateBanner tone="error" message={error} onRetry={reload} />}
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={() => setNotice(null)} />}

      {loading ? <StateBanner tone="loading" message="Loading settings..." /> : (
        <>
          <BusinessSettingsForm token={token} initial={settings} onSaved={reload} />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {LOGO_TYPES.map((item) => (
              <SectionCard key={item.id} className="flex flex-col items-center text-center gap-3">
                <h2 className="text-lg font-bold text-slate-900">{item.label}</h2>
                <p className="text-xs text-slate-600">{item.desc}</p>
                <div className="w-full h-28 rounded-lg border-2 border-dashed border-slate-200 bg-slate-50 flex items-center justify-center p-3">
                  {settings[item.id] ? (
                    <img src={resolveAssetUrl(settings[item.id] || '')} alt={item.label} className="max-h-full max-w-full object-contain" />
                  ) : (
                    <span className="text-xs font-medium text-slate-400">No image uploaded</span>
                  )}
                </div>
                <p className="text-[11px] font-bold text-slate-500 uppercase">{item.size}</p>
                <input type="file" id={`upload-${item.id}`} accept="image/*" className="hidden" onChange={(e) => handleUpload(e, item.id)} />
                <Button variant="secondary" loading={uploading === item.id} onClick={() => document.getElementById(`upload-${item.id}`)?.click()}>
                  {settings[item.id] ? 'Change Image' : 'Upload Image'}
                </Button>
              </SectionCard>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
