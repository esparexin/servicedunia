import Link from 'next/link';
import type { ServiceDto } from '@servicedunia/contracts';
import type { LaptopRepairGroup } from '@/lib/laptopCatalogue';
import { ServiceCardGrid } from '@/components/public/ServiceCardGrid';

export function ServiceGroupDirectory({
  id,
  title,
  subtitle,
  categorySlug,
  groups,
  services,
}: {
  id: string;
  title: string;
  subtitle: string;
  categorySlug: string;
  groups: LaptopRepairGroup[];
  services: ServiceDto[];
}) {
  const serviceBySlug = new Map(services.map((s) => [s.slug, s]));
  const groupedSlugs = new Set(groups.flatMap((g) => g.slugs));
  const extraServices = services.filter((s) => !groupedSlugs.has(s.slug));

  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="border-t border-[var(--brand-border)] pt-6 space-y-5">
      <div className="space-y-1">
        <h2 id={`${id}-heading`} className="font-bold text-[var(--brand-text)]">{title}</h2>
        <p className="text-sm text-[var(--brand-muted)]">{subtitle}</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {groups.map((group) => {
          const matched = group.slugs.map((slug) => serviceBySlug.get(slug)).filter((s): s is ServiceDto => Boolean(s));
          if (matched.length === 0) return null;
          return (
            <div key={group.id} className="p-4 rounded-xl bg-white border border-[var(--brand-border)] space-y-2.5">
              <h3 className="font-bold text-base text-[var(--brand-text)]">{group.title}</h3>
              {group.note && <p className="text-xs text-[var(--brand-muted)] leading-relaxed">{group.note}</p>}
              <ul className="space-y-1.5">
                {matched.map((svc) => (
                  <li key={`${group.id}-${svc._id}`}>
                    <Link
                      href={`/services/${categorySlug}/${svc.slug}`}
                      className="min-h-[44px] flex items-start justify-between gap-2 py-1.5 text-sm font-semibold text-[var(--brand-primary)] hover:underline"
                    >
                      <span>{svc.title}</span>
                      <span aria-hidden="true" className="shrink-0">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
              {group.id === 'data' && (
                <Link href="/services/data-recovery" className="inline-flex min-h-[44px] items-center text-xs font-semibold text-[var(--brand-green)] hover:underline">
                  Explore Dedicated Data Recovery Services →
                </Link>
              )}
            </div>
          );
        })}
      </div>
      {extraServices.length > 0 && <ServiceCardGrid services={extraServices} fallbackCategorySlug={categorySlug} />}
    </section>
  );
}
