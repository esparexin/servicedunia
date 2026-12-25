import Link from 'next/link';
import type { BlogDto } from '@servicedunia/contracts';

export function RelatedGuidesSection({
  guides,
  title = 'Helpful Repair & Troubleshooting Guides',
  headingId = 'related-guides-heading',
}: {
  guides: BlogDto[];
  title?: string;
  headingId?: string;
}) {
  if (guides.length === 0) return null;

  return (
    <section aria-labelledby={headingId} className="bg-white border border-[var(--brand-border)] rounded-xl p-5 sm:p-6 space-y-3">
      <h2 id={headingId} className="text-lg font-bold text-[var(--brand-text)]">
        {title}
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
        {guides.map((guide) => (
          <Link
            key={guide._id}
            href={`/blog/${guide.slug}`}
            className="min-h-[44px] flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-[var(--brand-bg)] border border-[var(--brand-border)] hover:border-[var(--brand-primary)] font-semibold text-[var(--brand-primary)]"
          >
            <span>{guide.title}</span>
            <span aria-hidden="true">→</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
