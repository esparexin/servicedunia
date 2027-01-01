'use client';

import { useEffect, useState } from 'react';
import { MEDIA_TARGETS, type GalleryImageDto } from '@servicedunia/contracts';
import { adminGetAbout, adminUpdateAbout, resolveAssetUrl, type AboutStatus } from '@/lib/api';
import { resolveGalleryImages } from '@/lib/media';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { Button } from '@/components/ui/Button';
import { FormInput, FormSelect, FormTextarea } from '@/components/ui/FormField';
import { GalleryManagerField } from '@/components/ui/GalleryManagerField';
import { SectionCard } from '@/components/ui/Card';
import { StateBanner } from '@/components/ui/StateBanner';

type AboutFormState = {
  description: string;
  mission: string;
  vision: string;
  serviceArea: string;
  image: string;
  images: GalleryImageDto[];
  status: AboutStatus;
};

const EMPTY_FORM: AboutFormState = { description: '', mission: '', vision: '', serviceArea: '', image: '', images: [], status: 'DRAFT' };

export function AboutEditorPanel() {
  const { token, admin } = useAdminAuth();
  const isSuperAdmin = admin?.role === 'SUPER_ADMIN';
  const [form, setForm] = useState<AboutFormState>(EMPTY_FORM);
  const { busy, notice, fieldErrors, setNotice, clearFieldError, clearNotice, runMutation } = useMutationFeedback();

  const { data, loading, error, reload } = useAsyncResource(
    () => adminGetAbout(token || '').then((res) => res.data),
    null,
    [token],
    Boolean(token),
  );
  const isDirty = Boolean(data && (form.description !== (data.description || '') || form.mission !== (data.mission || '') || form.vision !== (data.vision || '')));
  useUnsavedChangesGuard(isDirty);

  useEffect(() => {
    if (!data) return;
    Promise.resolve().then(() => {
      setForm({
        description: data.description || '',
        mission: data.mission || '',
        vision: data.vision || '',
        serviceArea: data.serviceArea || '',
        image: data.image || '',
        images: resolveGalleryImages({
          images: data.images,
          legacyUrl: data.image,
          fallbackAlt: 'ServiceDunia repair center in Macherla, Palnadu',
          resolveUrl: resolveAssetUrl,
        }),
        status: data.status || 'DRAFT',
      });
    });
  }, [data]);

  const isLockedForAdmin = !isSuperAdmin && data?.status === 'PUBLISHED';

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token || isLockedForAdmin) return;
    const payload = isSuperAdmin ? form : { ...form, status: 'DRAFT' as AboutStatus };
    const saved = await runMutation(() => adminUpdateAbout(token, payload), 'About Us content saved successfully.');
    if (saved) reload();
  };

  if (loading) return <StateBanner tone="loading" message="Loading About Us content..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--brand-primary)]">About Us Management</h1>
          <p className="text-[var(--brand-muted)] text-sm">Draft by default. Only Super Admin may publish or modify published About Us copy.</p>
        </div>
        <Button variant="accent" loading={busy} disabled={isLockedForAdmin} onClick={handleSubmit}>Save Changes</Button>
      </div>

      {error && <StateBanner tone="error" message={error} onRetry={reload} />}
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      <SectionCard>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            <FormTextarea label="Company Description" required rows={6} error={fieldErrors.description} value={form.description} onChange={(e) => { clearFieldError('description'); setForm((f) => ({ ...f, description: e.target.value })); }} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormTextarea label="Our Mission" rows={4} error={fieldErrors.mission} value={form.mission} onChange={(e) => { clearFieldError('mission'); setForm((f) => ({ ...f, mission: e.target.value })); }} />
              <FormTextarea label="Our Vision" rows={4} error={fieldErrors.vision} value={form.vision} onChange={(e) => { clearFieldError('vision'); setForm((f) => ({ ...f, vision: e.target.value })); }} />
            </div>
            <FormInput
              label="Service Area Coverage"
              error={fieldErrors.serviceArea}
              placeholder="e.g. Macherla, Palnadu, Andhra Pradesh"
              value={form.serviceArea}
              onChange={(e) => { clearFieldError('serviceArea'); setForm((f) => ({ ...f, serviceArea: e.target.value })); }}
            />
          </div>

          <div className="space-y-5">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              {isSuperAdmin ? (
                <FormSelect label="Publish Status" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as AboutStatus }))}>
                  <option value="DRAFT">DRAFT - Hidden from public</option>
                  <option value="PUBLISHED">PUBLISHED - Visible to public</option>
                </FormSelect>
              ) : (
                <p className="text-xs font-semibold text-slate-600">
                  Status: <strong>{form.status}</strong> — Super Admin required to publish or edit published About copy.
                </p>
              )}
            </div>
            <GalleryManagerField
              label="Center Gallery Images"
              token={token || ''}
              target={MEDIA_TARGETS.ABOUT}
              filenameHint="servicedunia-macherla-about"
              defaultAlt="ServiceDunia repair center in Macherla, Palnadu"
              images={form.images}
              disabled={isLockedForAdmin}
              onChange={(images) => setForm((f) => ({ ...f, images, image: images[0]?.secure_url || '' }))}
              onError={(msg) => setNotice({ tone: 'error', message: msg })}
            />
          </div>
        </form>
      </SectionCard>
    </div>
  );
}
