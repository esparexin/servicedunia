'use client';

import { useEffect, useState } from 'react';
import { MEDIA_LIMITS, MEDIA_TARGETS, updateSiteSettingsSchema, type UpdateSiteSettingsInput } from '@servicedunia/contracts';
import { adminUpdateSettings, type SiteSettings } from '@/lib/api';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { Button } from '@/components/ui/Button';
import { CollapsibleSection } from '@/components/ui/CollapsibleSection';
import { FormInput } from '@/components/ui/FormField';
import { GalleryManagerField } from '@/components/ui/GalleryManagerField';
import { StateBanner } from '@/components/ui/StateBanner';
import { BrandSeoSettingsFields } from './BrandSeoSettingsFields';
import { QuoteSettingsSection } from './QuoteSettingsSection';
import { buildSettingsFormState, ServiceCoverageFields } from './ServiceCoverageFields';

export type SettingsFormTab = 'business' | 'coverage' | 'brand';

const COVERAGE_FIELDS = new Set(['googleMapsUrl', 'googleMapsEmbedUrl', 'googleBusinessProfileUrl', 'serviceAreas']);
const BRAND_FIELDS = new Set(['gtmId', 'ga4MeasurementId', 'gscVerification', 'bingVerification', 'heroGallery', 'centerGallery']);

export function BusinessSettingsForm({
  token,
  initial,
  activeTab = 'business',
  onFocusTab,
  onSaved,
}: {
  token: string | null;
  initial: SiteSettings;
  activeTab?: SettingsFormTab;
  onFocusTab?: (tab: SettingsFormTab) => void;
  onSaved: () => void;
}) {
  const { busy, notice, fieldErrors, setNotice, clearFieldError, clearNotice, validateField, runValidatedMutation } = useMutationFeedback();
  const [form, setForm] = useState<UpdateSiteSettingsInput>(() => buildSettingsFormState(initial));
  const [dirty, setDirty] = useState(false);
  useUnsavedChangesGuard(dirty);

  useEffect(() => {
    Promise.resolve().then(() => { setForm(buildSettingsFormState(initial)); setDirty(false); });
  }, [initial]);

  useEffect(() => {
    const keys = Object.keys(fieldErrors);
    if (!onFocusTab || keys.length === 0) return;
    if (keys.some((k) => COVERAGE_FIELDS.has(k)) && activeTab !== 'coverage') onFocusTab('coverage');
    else if (keys.some((k) => BRAND_FIELDS.has(k)) && activeTab !== 'brand') onFocusTab('brand');
  }, [fieldErrors, activeTab, onFocusTab]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const saved = await runValidatedMutation(updateSiteSettingsSchema, form, (v) => adminUpdateSettings(token, v), 'Business settings saved successfully.');
    if (saved) { setDirty(false); onSaved(); }
  };

  const setField = (key: keyof UpdateSiteSettingsInput, value: string) => {
    clearFieldError(key);
    setDirty(true);
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 min-w-0">
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}
      <div hidden={activeTab !== 'business'} className="min-w-0">
        <CollapsibleSection title="Business Identity & Contact" hint="Brand, phone, WhatsApp & hours" defaultOpen>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <FormInput label="Brand Name" error={fieldErrors.brandName} value={form.brandName || ''} onChange={(e) => setField('brandName', e.target.value)} />
            <FormInput label="Support Email" type="email" error={fieldErrors.email} value={form.email || ''} onChange={(e) => setField('email', e.target.value)} />
            <FormInput label="Opening Hours Label" value={form.openingHoursLabel || ''} onChange={(e) => setField('openingHoursLabel', e.target.value)} />
            <FormInput label="Phone Display" type="tel" inputMode="tel" error={fieldErrors.phoneDisplay} value={form.phoneDisplay || ''} onChange={(e) => setField('phoneDisplay', e.target.value)} />
            <FormInput label="WhatsApp Number (digits)" type="tel" inputMode="tel" error={fieldErrors.whatsappNumber} value={form.whatsappNumber || ''} onChange={(e) => setField('whatsappNumber', e.target.value)} />
            <div className="md:col-span-2 lg:col-span-3">
              <FormInput label="Default WhatsApp Free Diagnosis Message" value={form.whatsappDiagnosisMessage || ''} onChange={(e) => setField('whatsappDiagnosisMessage', e.target.value)} />
            </div>
          </div>
        </CollapsibleSection>
        <CollapsibleSection title="Physical Address" hint="NAP location details">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div className="md:col-span-2"><FormInput label="Street Address" value={form.streetAddress || ''} onChange={(e) => setField('streetAddress', e.target.value)} /></div>
            <FormInput label="Postal Code" value={form.postalCode || ''} onChange={(e) => setField('postalCode', e.target.value)} />
            <FormInput label="City" value={form.city || ''} onChange={(e) => setField('city', e.target.value)} />
            <FormInput label="District" value={form.district || ''} onChange={(e) => setField('district', e.target.value)} />
            <FormInput label="State" value={form.state || ''} onChange={(e) => setField('state', e.target.value)} />
            <FormInput label="State Code" value={form.stateCode || ''} onChange={(e) => setField('stateCode', e.target.value)} />
          </div>
        </CollapsibleSection>
        <QuoteSettingsSection form={form} onFieldChange={setField} onToggleAutoIssue={(quoteAutoIssue) => { setDirty(true); setForm((prev) => ({ ...prev, quoteAutoIssue })); }} />
      </div>
      <div hidden={activeTab !== 'coverage'} className="min-w-0">
        <CollapsibleSection title="Google Maps & Business Profile" hint="Verified ServiceDunia links" defaultOpen>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
            <FormInput label="Google Maps Link" type="url" error={fieldErrors.googleMapsUrl} value={form.googleMapsUrl || ''} onBlur={() => validateField(updateSiteSettingsSchema, form, 'googleMapsUrl')} onChange={(e) => setField('googleMapsUrl', e.target.value)} />
            <FormInput
              label="Google Maps Embed URL" type="url" error={fieldErrors.googleMapsEmbedUrl}
              value={form.googleMapsEmbedUrl || ''}
              onBlur={() => validateField(updateSiteSettingsSchema, form, 'googleMapsEmbedUrl')}
              onChange={(e) => setField('googleMapsEmbedUrl', e.target.value)}
            />
            <FormInput
              label="Google Business Profile URL" type="url" error={fieldErrors.googleBusinessProfileUrl}
              value={form.googleBusinessProfileUrl || ''}
              onBlur={() => validateField(updateSiteSettingsSchema, form, 'googleBusinessProfileUrl')}
              onChange={(e) => setField('googleBusinessProfileUrl', e.target.value)}
            />
          </div>
        </CollapsibleSection>
        <CollapsibleSection title="Service Coverage Areas" hint={`${(form.serviceAreas || []).length} locations`}>
          <ServiceCoverageFields areas={form.serviceAreas || []} onChange={(serviceAreas) => { setDirty(true); setForm((prev) => ({ ...prev, serviceAreas })); }} />
        </CollapsibleSection>
      </div>

      <div hidden={activeTab !== 'brand'} className="min-w-0">
        <BrandSeoSettingsFields token={token} settings={initial} form={form} fieldErrors={fieldErrors} onFieldChange={setField} onLogoUploaded={onSaved} />
        <CollapsibleSection title="Site & Center Galleries" hint="Hero & Macherla facility photos">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <GalleryManagerField
              label="Homepage Hero Images" token={token || ''} target={MEDIA_TARGETS.HERO}
              filenameHint="servicedunia-macherla-hero" maxItems={MEDIA_LIMITS.MAX_HERO_IMAGES}
              defaultAlt="ServiceDunia computer and laptop repair bench in Macherla, Palnadu"
              images={form.heroGallery || []}
              onChange={(heroGallery) => { setDirty(true); setForm((prev) => ({ ...prev, heroGallery })); }}
              onError={(msg) => setNotice({ tone: 'error', message: msg })}
            />
            <GalleryManagerField
              label="Macherla Service Center Gallery" token={token || ''} target={MEDIA_TARGETS.LOCATIONS}
              filenameHint="servicedunia-macherla-center"
              defaultAlt="ServiceDunia laptop and desktop repair facility in Macherla"
              images={form.centerGallery || []}
              onChange={(centerGallery) => { setDirty(true); setForm((prev) => ({ ...prev, centerGallery })); }}
              onError={(msg) => setNotice({ tone: 'error', message: msg })}
            />
          </div>
        </CollapsibleSection>
      </div>

      <div className="pt-2 border-t border-[var(--brand-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 min-w-0">
        <span className="text-xs text-[var(--brand-muted)]">{dirty ? 'Unsaved changes across Business, Maps & Brand tabs.' : 'All settings synced.'}</span>
        <Button type="submit" variant="accent" loading={busy} className="w-full sm:w-auto">Save Business Settings</Button>
      </div>
    </form>
  );
}
