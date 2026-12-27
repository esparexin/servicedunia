import {
  ARCHITECTURE_LABELS,
  UPGRADE_COMPATIBILITY_LABELS,
} from '@servicedunia/contracts';
import type { DeviceModel } from '@/lib/api';

export function BrandModelsSection({ brandName, models }: { brandName: string; models: DeviceModel[] }) {
  if (models.length === 0) return null;

  return (
    <section aria-labelledby="brand-models-heading" className="border-t border-[var(--brand-border)] pt-6 space-y-3">
      <div className="space-y-1">
        <h2 id="brand-models-heading" className="font-bold text-[var(--brand-text)]">
          Verified {brandName} Models &amp; Upgrade Reference
        </h2>
        <p className="text-xs sm:text-sm text-[var(--brand-muted)]">
          Manufacturer-checked identifiers and memory/storage upgradeability. Exact sub-configuration is verified by serial number at intake.
        </p>
      </div>

      <ul className="divide-y divide-[var(--brand-border)] border-y border-[var(--brand-border)]">
        {models.map((m) => (
          <li key={m._id} className="py-3.5 space-y-1 text-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <p className="font-semibold text-[var(--brand-text)]">
                {m.modelName}
                {m.modelIdentifiers && m.modelIdentifiers.length > 0 && (
                  <span className="font-normal text-xs text-[var(--brand-muted)]"> ({m.modelIdentifiers.join(', ')})</span>
                )}
              </p>
              <p className="text-xs text-[var(--brand-muted)]">
                {m.modelFamily}
                {m.generation ? ` · ${m.generation}` : ''}
                {m.releaseYear ? ` · ${m.releaseYear}` : ''}
                {m.architecture ? ` · ${ARCHITECTURE_LABELS[m.architecture] || m.architecture}` : ''}
              </p>
            </div>

            {m.hardwareSummary && <p className="text-xs sm:text-sm text-[var(--brand-muted)]">{m.hardwareSummary}</p>}

            <p className="text-xs text-[var(--brand-text)] flex flex-wrap gap-x-4 gap-y-1">
              <span><strong>RAM:</strong> {UPGRADE_COMPATIBILITY_LABELS[m.ramCompatibility] || m.ramCompatibility}</span>
              <span><strong>Storage:</strong> {UPGRADE_COMPATIBILITY_LABELS[m.storageCompatibility] || m.storageCompatibility}</span>
            </p>

            {m.compatibilityNote && <p className="text-xs text-[var(--brand-muted)]">{m.compatibilityNote}</p>}

            {(m.lastVerifiedAt || (m.verificationSources && m.verificationSources.length > 0)) && (
              <p className="text-xs text-[var(--brand-muted)] flex flex-wrap items-center gap-x-2">
                {m.lastVerifiedAt && <span>Verified {new Date(m.lastVerifiedAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</span>}
                {m.verificationSources?.map((src) => (
                  <a key={src.url} href={src.url} target="_blank" rel="noopener noreferrer" className="text-[var(--brand-primary)] hover:underline">
                    {src.label} ↗
                  </a>
                ))}
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
