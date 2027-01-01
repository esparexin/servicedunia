'use client';

import type { UpdateSiteSettingsInput } from '@servicedunia/contracts';
import type { SiteSettings } from '@/lib/api';
import { CollapsibleSection } from '@/components/ui/CollapsibleSection';
import { FormInput } from '@/components/ui/FormField';
import { LogoUploadFields } from './LogoUploadFields';

export function BrandSeoSettingsFields({
  token,
  settings,
  form,
  fieldErrors,
  onFieldChange,
  onLogoUploaded,
}: {
  token: string | null;
  settings: SiteSettings;
  form: UpdateSiteSettingsInput;
  fieldErrors: Record<string, string>;
  onFieldChange: (key: keyof UpdateSiteSettingsInput, value: string) => void;
  onLogoUploaded: () => void;
}) {
  return (
    <>
      <CollapsibleSection title="Analytics & Search Verification" hint="GTM, GA4, GSC, Bing" defaultOpen>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <FormInput label="GTM Container ID (GTM-XXXX)" error={fieldErrors.gtmId} value={form.gtmId || ''} onChange={(e) => onFieldChange('gtmId', e.target.value)} />
          <FormInput label="GA4 Measurement ID (G-XXXX)" error={fieldErrors.ga4MeasurementId} value={form.ga4MeasurementId || ''} onChange={(e) => onFieldChange('ga4MeasurementId', e.target.value)} />
          <FormInput label="Google Search Console Token" error={fieldErrors.gscVerification} value={form.gscVerification || ''} onChange={(e) => onFieldChange('gscVerification', e.target.value)} />
          <FormInput label="Bing Webmaster Token" error={fieldErrors.bingVerification} value={form.bingVerification || ''} onChange={(e) => onFieldChange('bingVerification', e.target.value)} />
        </div>
      </CollapsibleSection>

      <CollapsibleSection title="Brand Logos & Favicon" hint="Header, footer & icon assets">
        <LogoUploadFields token={token} settings={settings} onUploaded={onLogoUploaded} />
      </CollapsibleSection>
    </>
  );
}
