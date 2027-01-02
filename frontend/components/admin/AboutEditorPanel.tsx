'use client';

import { useEffect, useState } from 'react';
import { MEDIA_TARGETS, PERMISSIONS, updateAboutSchema, type GalleryImageDto } from '@servicedunia/contracts';
import { adminGetAbout, adminUpdateAbout, resolveAssetUrl, type AboutStatus } from '@/lib/api';
import { resolveGalleryImages } from '@/lib/media';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { Button } from '@/components/ui/Button';
import { CollapsibleSection } from '@/components/ui/CollapsibleSection';
import { FormInput, FormSelect, FormTextarea } from '@/components/ui/FormField';
import { GalleryManagerField } from '@/components/ui/GalleryManagerField';
import { PageHeader, SectionCard } from '@/components/ui/Card';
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

export function AboutEditorPanel({ embedded = false }: { embedded?: boolean }) {
  const { token, can } = useAdminAuth();
  const canRead = can(PERMISSIONS.CMS_ABOUT_READ);
  const canWrite = can(PERMISSIONS.CMS_ABOUT_WRITE);
  const canPublish = can(PERMISSIONS.CMS_ABOUT_PUBLISH);
  const [form, setForm] = useState<AboutFormState>(EMPTY_FORM);
  const { busy, notice, fieldErrors, setNotice, clearFieldError, clearNotice, validateField, runValidatedMutation } = useMutationFeedback();

  const { data, loading, error, reload } = useAsyncResource(
    (signal) => adminGetAbout(token || '', signal).then((res) => res.data),
    null,
    [token],
    Boolean(token) && canRead,
  );
  const isDirty = Boolean(
    data &&
      (form.description !== (data.description || '') ||
        form.mission !== (data.mission || '') ||
        form.vision !== (data.vision || '') ||
        form.serviceArea !== (data.serviceArea || '') ||
        form.status !== (data.status || 'DRAFT')),
  );
  useUnsavedChangesGuard(isDirty);

  useEffect(() => {
    if (!data) return;
    Promise.resolve().then(() => setForm({
      description: data.description || '',
      mission: data.mission || '',
      vision: data.vision || '',
      serviceArea: data.serviceArea || '',
      image: data.image || '',
      images: resolveGalleryImages({ images: data.images, legacyUrl: data.image, fallbackAlt: 'ServiceDunia repair center in Macherla, Palnadu', resolveUrl: resolveAssetUrl }),
      status: data.status || 'DRAFT',
    }));
  }, [data]);

  const isLockedForAdmin = !canWrite || (!canPublish && data?.status === 'PUBLISHED');

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token || isLockedForAdmin) return;
    const payload = canPublish ? form : { ...form, status: 'DRAFT' as AboutStatus };
    const saved = await runValidatedMutation(updateAboutSchema, payload, (valid) => adminUpdateAbout(token, valid), 'About Us content saved successfully.');
    if (saved) reload();
  };

  if (loading) return <StateBanner tone="loading" message="Loading About Us content..." />;

  const content = (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {error && <StateBanner tone="error" message={error} onRetry={reload} />}
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}
      {isLockedForAdmin && <StateBanner tone="info" message="Published About Us copy can only be edited or unpublished by a Super Admin." />}

      <div>
        <CollapsibleSection title="Company Profile & Publication" hint="Public summary & visibility" defaultOpen>
          <div className="space-y-3.5">
            <FormTextarea
              label="Company Description" required rows={5} disabled={isLockedForAdmin} error={fieldErrors.description}
              value={form.description}
              onBlur={() => validateField(updateAboutSchema, form, 'description')}
              onChange={(e) => { clearFieldError('description'); setForm((f) => ({ ...f, description: e.target.value })); }}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <FormInput
                label="Service Area Coverage" disabled={isLockedForAdmin} error={fieldErrors.serviceArea}
                placeholder="e.g. Macherla, Palnadu, Andhra Pradesh" value={form.serviceArea}
                onChange={(e) => { clearFieldError('serviceArea'); setForm((f) => ({ ...f, serviceArea: e.target.value })); }}
              />
              {canPublish ? (
                <FormSelect label="Publish Status" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as AboutStatus }))}>
                  <option value="DRAFT">DRAFT — Hidden from public</option>
                  <option value="PUBLISHED">PUBLISHED — Visible to public</option>
                </FormSelect>
              ) : (
                <p className="text-xs font-semibold text-[var(--brand-muted)] self-end pb-2">Status: <strong>{form.status}</strong></p>
              )}
            </div>
          </div>
        </CollapsibleSection>

        <CollapsibleSection title="Mission & Vision" hint="Optional brand statements">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <FormTextarea label="Our Mission" rows={4} disabled={isLockedForAdmin} error={fieldErrors.mission} value={form.mission} onChange={(e) => { clearFieldError('mission'); setForm((f) => ({ ...f, mission: e.target.value })); }} />
            <FormTextarea label="Our Vision" rows={4} disabled={isLockedForAdmin} error={fieldErrors.vision} value={form.vision} onChange={(e) => { clearFieldError('vision'); setForm((f) => ({ ...f, vision: e.target.value })); }} />
          </div>
        </CollapsibleSection>

        <CollapsibleSection title="About Gallery Images" hint={`${form.images.length} uploaded`}>
          <GalleryManagerField
            label="Center Gallery Images" token={token || ''} target={MEDIA_TARGETS.ABOUT}
            filenameHint="servicedunia-macherla-about" defaultAlt="ServiceDunia repair center in Macherla, Palnadu"
            images={form.images} disabled={isLockedForAdmin}
            onChange={(images) => setForm((f) => ({ ...f, images, image: images[0]?.secure_url || '' }))}
            onError={(msg) => setNotice({ tone: 'error', message: msg })}
          />
        </CollapsibleSection>
      </div>

      <div className="pt-2 border-t border-[var(--brand-border)] flex justify-end">
        <Button type="submit" variant="accent" loading={busy} disabled={isLockedForAdmin}>Save About Us</Button>
      </div>
    </form>
  );

  return (
    <PermissionGate anyOf={[PERMISSIONS.CMS_ABOUT_READ]}>
      {embedded ? content : (
        <div className="space-y-4">
          <PageHeader title="About Us" />
          <SectionCard>{content}</SectionCard>
        </div>
      )}
    </PermissionGate>
  );
}
