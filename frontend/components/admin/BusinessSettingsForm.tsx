'use client';

import { useEffect, useState } from 'react';
import { BUSINESS_SETTINGS, type UpdateSiteSettingsInput } from '@servicedunia/contracts';
import { adminUpdateSettings, type SiteSettings } from '@/lib/api';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { FormInput } from '@/components/ui/FormField';
import { StateBanner } from '@/components/ui/StateBanner';

export function BusinessSettingsForm({
  token,
  initial,
  onSaved,
}: {
  token: string | null;
  initial: SiteSettings;
  onSaved: () => void;
}) {
  const { busy, notice, clearNotice, runMutation } = useMutationFeedback();
  const [form, setForm] = useState<UpdateSiteSettingsInput>({
    brandName: initial.brandName || BUSINESS_SETTINGS.brandName,
    phoneDisplay: initial.phoneDisplay || BUSINESS_SETTINGS.phoneDisplay,
    whatsappNumber: initial.whatsappNumber || BUSINESS_SETTINGS.whatsappNumber,
    whatsappDiagnosisMessage: initial.whatsappDiagnosisMessage || BUSINESS_SETTINGS.whatsappDiagnosisMessage,
    email: initial.email || BUSINESS_SETTINGS.email,
    streetAddress: initial.streetAddress || BUSINESS_SETTINGS.address.street,
    city: initial.city || BUSINESS_SETTINGS.address.city,
    district: initial.district || BUSINESS_SETTINGS.address.district,
    state: initial.state || BUSINESS_SETTINGS.address.state,
    stateCode: initial.stateCode || BUSINESS_SETTINGS.address.stateCode,
    postalCode: initial.postalCode || BUSINESS_SETTINGS.address.postalCode,
    openingHoursLabel: initial.openingHoursLabel || BUSINESS_SETTINGS.openingHours.label,
    googleMapsUrl: initial.googleMapsUrl || BUSINESS_SETTINGS.googleMapsUrl,
    googleMapsEmbedUrl: initial.googleMapsEmbedUrl || '',
    googleBusinessProfileUrl: initial.googleBusinessProfileUrl || '',
    gtmId: initial.gtmId || '',
    ga4MeasurementId: initial.ga4MeasurementId || '',
    gscVerification: initial.gscVerification || '',
    bingVerification: initial.bingVerification || '',
  });

  useEffect(() => {
    Promise.resolve().then(() => {
      setForm({
        brandName: initial.brandName || BUSINESS_SETTINGS.brandName,
        phoneDisplay: initial.phoneDisplay || BUSINESS_SETTINGS.phoneDisplay,
        whatsappNumber: initial.whatsappNumber || BUSINESS_SETTINGS.whatsappNumber,
        whatsappDiagnosisMessage: initial.whatsappDiagnosisMessage || BUSINESS_SETTINGS.whatsappDiagnosisMessage,
        email: initial.email || BUSINESS_SETTINGS.email,
        streetAddress: initial.streetAddress || BUSINESS_SETTINGS.address.street,
        city: initial.city || BUSINESS_SETTINGS.address.city,
        district: initial.district || BUSINESS_SETTINGS.address.district,
        state: initial.state || BUSINESS_SETTINGS.address.state,
        stateCode: initial.stateCode || BUSINESS_SETTINGS.address.stateCode,
        postalCode: initial.postalCode || BUSINESS_SETTINGS.address.postalCode,
        openingHoursLabel: initial.openingHoursLabel || BUSINESS_SETTINGS.openingHours.label,
        googleMapsUrl: initial.googleMapsUrl || BUSINESS_SETTINGS.googleMapsUrl,
        googleMapsEmbedUrl: initial.googleMapsEmbedUrl || '',
        googleBusinessProfileUrl: initial.googleBusinessProfileUrl || '',
        gtmId: initial.gtmId || '',
        ga4MeasurementId: initial.ga4MeasurementId || '',
        gscVerification: initial.gscVerification || '',
        bingVerification: initial.bingVerification || '',
      });
    });
  }, [initial]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const saved = await runMutation(() => adminUpdateSettings(token, form), 'Business settings saved successfully.');
    if (saved) onSaved();
  };

  const setField = (key: keyof UpdateSiteSettingsInput, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <SectionCard className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-blue-900">Business &amp; Search Configuration</h2>
          <p className="text-xs text-slate-600">Central source of truth for NAP, WhatsApp Free Diagnosis, Maps, and Analytics verification IDs.</p>
        </div>
      </div>

      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <FormInput label="Brand Name" value={form.brandName || ''} onChange={(e) => setField('brandName', e.target.value)} />
        <FormInput label="Phone Display" value={form.phoneDisplay || ''} onChange={(e) => setField('phoneDisplay', e.target.value)} />
        <FormInput label="WhatsApp Number (digits)" value={form.whatsappNumber || ''} onChange={(e) => setField('whatsappNumber', e.target.value)} />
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
        <FormInput label="Google Maps Link" value={form.googleMapsUrl || ''} onChange={(e) => setField('googleMapsUrl', e.target.value)} />
        <FormInput label="Google Maps Embed URL" value={form.googleMapsEmbedUrl || ''} onChange={(e) => setField('googleMapsEmbedUrl', e.target.value)} />
        <FormInput label="Google Business Profile URL" value={form.googleBusinessProfileUrl || ''} onChange={(e) => setField('googleBusinessProfileUrl', e.target.value)} />
        <FormInput label="GTM Container ID (GTM-XXXX)" value={form.gtmId || ''} onChange={(e) => setField('gtmId', e.target.value)} />
        <FormInput label="GA4 Measurement ID (G-XXXX)" value={form.ga4MeasurementId || ''} onChange={(e) => setField('ga4MeasurementId', e.target.value)} />
        <FormInput label="Google Search Console Token" value={form.gscVerification || ''} onChange={(e) => setField('gscVerification', e.target.value)} />
        <FormInput label="Bing Webmaster Token" value={form.bingVerification || ''} onChange={(e) => setField('bingVerification', e.target.value)} />
        <div className="col-span-full pt-2">
          <Button type="submit" variant="accent" loading={busy}>Save Business Settings</Button>
        </div>
      </form>
    </SectionCard>
  );
}
