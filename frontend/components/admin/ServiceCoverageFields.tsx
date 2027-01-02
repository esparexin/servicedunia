'use client';

import { useState } from 'react';
import {
  BUSINESS_SETTINGS,
  CONTENT_STATUS,
  PAGINATION_DEFAULTS,
  resolveBusinessSettings,
  type ContentStatus,
  type ServiceAreaDto,
  type SiteSettingsDto,
  type UpdateSiteSettingsInput,
} from '@servicedunia/contracts';
import { Button } from '@/components/ui/Button';
import { FormInput } from '@/components/ui/FormField';
import { PaginationBar } from '@/components/ui/PaginationBar';

export function buildSettingsFormState(initial: SiteSettingsDto): UpdateSiteSettingsInput {
  const resolved = resolveBusinessSettings(initial);
  return {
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
    googleMapsUrl: resolved.googleMapsUrl,
    googleMapsEmbedUrl: resolved.googleMapsEmbedUrl,
    googleBusinessProfileUrl: resolved.googleBusinessProfileUrl,
    serviceAreas: initial.serviceAreas || [],
    heroGallery: initial.heroGallery || [],
    centerGallery: initial.centerGallery || [],
    gtmId: initial.gtmId || '',
    ga4MeasurementId: initial.ga4MeasurementId || '',
    gscVerification: initial.gscVerification || '',
    bingVerification: initial.bingVerification || '',
    quoteAutoIssue: Boolean(initial.quoteAutoIssue),
    quoteResponseTimeframe: initial.quoteResponseTimeframe || '',
    quoteTerms: initial.quoteTerms || '',
    quoteGstin: initial.quoteGstin || '',
  };
}

export function ServiceCoverageFields({
  areas,
  onChange,
}: {
  areas: ServiceAreaDto[];
  onChange: (next: ServiceAreaDto[]) => void;
}) {
  const [name, setName] = useState('');
  const [district, setDistrict] = useState('');
  const [state, setState] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState<number>(PAGINATION_DEFAULTS.DEFAULT_LIMIT);

  const addArea = () => {
    const clean = name.trim();
    if (!clean || areas.some((a) => a.name.toLowerCase() === clean.toLowerCase())) return;
    onChange([
      ...areas,
      {
        name: clean,
        mandal: '',
        district: district.trim(),
        state: state.trim(),
        aliases: [],
        geoNote: '',
        status: CONTENT_STATUS.DRAFT,
        isPrimary: false,
      },
    ]);
    setName('');
    setDistrict('');
    setState('');
  };

  const setStatus = (idx: number, status: ContentStatus) =>
    onChange(areas.map((a, i) => (i === idx ? { ...a, status } : a)));
  const pages = Math.max(1, Math.ceil(areas.length / limit));
  const safePage = Math.min(page, pages);
  const visibleAreas = areas.slice((safePage - 1) * limit, safePage * limit).map((a, i) => ({ area: a, idx: (safePage - 1) * limit + i }));

  return (
    <div className="space-y-3">
      <p className="text-xs text-[var(--brand-muted)]">Only PUBLISHED areas appear in public navigation, hero summary, and LocalBusiness schema.</p>
      <div className="divide-y divide-[var(--brand-border-subtle)] border border-[var(--brand-border)] rounded-xl bg-[var(--brand-surface-subtle)]">
        {visibleAreas.map(({ area, idx }) => (
          <div key={area.name} className="p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <span className="font-semibold text-[var(--brand-text)]">{area.name}</span>
              {(area.district || area.state) && (
                <span className="text-[var(--brand-muted)] ml-1.5">({[area.district, area.state].filter(Boolean).join(', ')})</span>
              )}
              {area.isPrimary && <span className="ml-2 font-semibold text-[var(--brand-primary)]">Primary Hub</span>}
            </div>
            <select aria-label={`Status for ${area.name}`} value={area.status} onChange={(e) => setStatus(idx, e.target.value as ContentStatus)}
              className="sd-compact sd-select h-9 bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-lg px-2.5 text-xs font-semibold text-[var(--brand-text)]">
              <option value={CONTENT_STATUS.DRAFT}>DRAFT</option>
              <option value={CONTENT_STATUS.PUBLISHED}>PUBLISHED</option>
              <option value={CONTENT_STATUS.ARCHIVED}>ARCHIVED</option>
            </select>
          </div>
        ))}
      </div>
      {areas.length > 0 && (
        <PaginationBar
          page={safePage}
          pages={pages}
          limit={limit}
          total={areas.length}
          onPageChange={setPage}
          onLimitChange={(next) => { setLimit(next); setPage(1); }}
          itemLabel="locations"
        />
      )}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
        <FormInput label="Add Candidate Town" placeholder="e.g. Gurazala" value={name} onChange={(e) => setName(e.target.value)} />
        <FormInput label="District" placeholder="e.g. Palnadu" value={district} onChange={(e) => setDistrict(e.target.value)} />
        <FormInput label="State" placeholder="e.g. Andhra Pradesh" value={state} onChange={(e) => setState(e.target.value)} />
        <Button type="button" size="sm" variant="secondary" onClick={addArea}>+ Add Area (Draft)</Button>
      </div>
    </div>
  );
}