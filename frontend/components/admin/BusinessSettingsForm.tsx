'use client';

import { useEffect, useState } from 'react';
import { MEDIA_LIMITS, MEDIA_TARGETS, updateSiteSettingsSchema, type UpdateSiteSettingsInput } from '@servicedunia/contracts';
import { adminUpdateSettings, type SiteSettings } from '@/lib/api';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { FormInput } from '@/components/ui/FormField';
import { GalleryManagerField } from '@/components/ui/GalleryManagerField';
import { StateBanner } from '@/components/ui/StateBanner';
import { buildSettingsFormState, ServiceCoverageFields } from './ServiceCoverageFields';

export function BusinessSettingsForm({
  token,
  initial,
  onSaved,
}: {
  token: string | null;
  initial: SiteSettings;
  onSaved: () => void;
}) {
  const { busy, notice, fieldErrors, setNotice, clearFieldError, clearNotice, validateField, runValidatedMutation } = useMutationFeedback();
  const [form, setForm] = useState<UpdateSiteSettingsInput>(() => buildSettingsFormState(initial));
  const [dirty, setDirty] = useState(false);
  useUnsavedChangesGuard(dirty);

  useEffect(() => {
    Promise.resolve().then(() => {
      setForm(buildSettingsFormState(initial));
      setDirty(false);
    });
  }, [initial]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const saved = await runValidatedMutation(
      updateSiteSettingsSchema,
      form,
      (valid) => adminUpdateSettings(token, valid),
      'Business settings saved successfully.',
    );
    if (saved) { setDirty(false); onSaved(); }
  };

  const setField = (key: keyof UpdateSiteSettingsInput, value: string) => {
    clearFieldError(key);
    setDirty(true);
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <SectionCard className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-[var(--brand-primary)]">Business &amp; Search Configuration</h2>
          <p className="text-xs text-[var(--brand-muted)]">Central source of truth for NAP, WhatsApp Free Diagnosis, Maps, and Analytics verification IDs.</p>
        </div>
      </div>

      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <FormInput label="Brand Name" error={fieldErrors.brandName} value={form.brandName || ''} onChange={(e) => setField('brandName', e.target.value)} />
        <FormInput label="Phone Display" type="tel" inputMode="tel" error={fieldErrors.phoneDisplay} value={form.phoneDisplay || ''} onChange={(e) => setField('phoneDisplay', e.target.value)} />
        <FormInput label="WhatsApp Number (digits)" type="tel" inputMode="tel" error={fieldErrors.whatsappNumber} value={form.whatsappNumber || ''} onChange={(e) => setField('whatsappNumber', e.target.value)} />
        <div className="md:col-span-2">
          <FormInput label="Default WhatsApp Free Diagnosis Message" value={form.whatsappDiagnosisMessage || ''} onChange={(e) => setField('whatsappDiagnosisMessage', e.target.value)} />
        </div>
        <FormInput label="Support Email" type="email" value={form.email || ''} onChange={(e) => setField('email', e.target.value)} />
        <FormInput label="Street Address" value={form.streetAddress || ''} onChange={(e) => setField('streetAddress', e.target.value)} />
        <FormInput label="City" value={form.city || ''} onChange={(e) => setField('city', e.target.value)} />
        <FormInput label="District" value={form.district || ''} onChange={(e) => setField('district', e.target.value)} />
        <FormInput label="State" value={form.state || ''} onChange={(e) => setField('state', e.target.value)} />
        <FormInput label="State Code" value={form.stateCode || ''} onChange={(e) => setField('stateCode', e.target.value)} />
        <FormInput label="Postal Code" value={form.postalCode || ''} onChange={(e) => setField('postalCode', e.target.value)} />
        <FormInput label="Opening Hours Label" value={form.openingHoursLabel || ''} onChange={(e) => setField('openingHoursLabel', e.target.value)} />
        <FormInput
          label="Google Maps Link"
          type="url"
          error={fieldErrors.googleMapsUrl}
          value={form.googleMapsUrl || ''}
          onBlur={() => validateField(updateSiteSettingsSchema, form, 'googleMapsUrl')}
          onChange={(e) => setField('googleMapsUrl', e.target.value)}
        />
        <FormInput
          label="Google Maps Embed URL"
          type="url"
          error={fieldErrors.googleMapsEmbedUrl}
          value={form.googleMapsEmbedUrl || ''}
          onBlur={() => validateField(updateSiteSettingsSchema, form, 'googleMapsEmbedUrl')}
          onChange={(e) => setField('googleMapsEmbedUrl', e.target.value)}
        />
        <FormInput
          label="Google Business Profile URL"
          type="url"
          error={fieldErrors.googleBusinessProfileUrl}
          value={form.googleBusinessProfileUrl || ''}
          onBlur={() => validateField(updateSiteSettingsSchema, form, 'googleBusinessProfileUrl')}
          onChange={(e) => setField('googleBusinessProfileUrl', e.target.value)}
        />
        <FormInput label="GTM Container ID (GTM-XXXX)" value={form.gtmId || ''} onChange={(e) => setField('gtmId', e.target.value)} />
        <FormInput label="GA4 Measurement ID (G-XXXX)" value={form.ga4MeasurementId || ''} onChange={(e) => setField('ga4MeasurementId', e.target.value)} />
        <FormInput label="Google Search Console Token" value={form.gscVerification || ''} onChange={(e) => setField('gscVerification', e.target.value)} />
        <FormInput label="Bing Webmaster Token" value={form.bingVerification || ''} onChange={(e) => setField('bingVerification', e.target.value)} />
        <ServiceCoverageFields
          areas={form.serviceAreas || []}
          onChange={(serviceAreas) => { setDirty(true); setForm((prev) => ({ ...prev, serviceAreas })); }}
        />
        <div className="col-span-full grid grid-cols-1 lg:grid-cols-2 gap-4 border-t border-[var(--brand-border)] pt-4">
          <GalleryManagerField
            label="Homepage Hero Images"
            token={token || ''}
            target={MEDIA_TARGETS.HERO}
            filenameHint="servicedunia-macherla-hero"
            defaultAlt="ServiceDunia computer and laptop repair bench in Macherla, Palnadu"
            maxItems={MEDIA_LIMITS.MAX_HERO_IMAGES}
            images={form.heroGallery || []}
            onChange={(heroGallery) => { setDirty(true); setForm((prev) => ({ ...prev, heroGallery })); }}
            onError={(msg) => setNotice({ tone: 'error', message: msg })}
          />
          <GalleryManagerField
            label="Macherla Service Center Gallery"
            token={token || ''}
            target={MEDIA_TARGETS.LOCATIONS}
            filenameHint="servicedunia-macherla-center"
            defaultAlt="ServiceDunia laptop and desktop repair facility in Macherla"
            images={form.centerGallery || []}
            onChange={(centerGallery) => { setDirty(true); setForm((prev) => ({ ...prev, centerGallery })); }}
            onError={(msg) => setNotice({ tone: 'error', message: msg })}
          />
        </div>
        <div className="col-span-full pt-2">
          <Button type="submit" variant="accent" loading={busy}>Save Business Settings</Button>
        </div>
      </form>
    </SectionCard>
  );
}
