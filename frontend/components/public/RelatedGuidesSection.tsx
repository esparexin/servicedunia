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
    <section aria-labelledby={headingId} className="border-t border-[var(--brand-border)] pt-6 space-y-2">
      <h2 id={headingId} className="text-lg sm:text-xl font-bold text-[var(--brand-text)]">
        {title}
      </h2>
      <ul className="divide-y divide-[var(--brand-border)]">
        {guides.map((guide) => (
          <li key={guide._id}>
            <Link
              href={`/blog/${guide.slug}`}
              className="group min-h-[44px] py-3 flex items-baseline justify-between gap-3 text-sm sm:text-base font-semibold text-[var(--brand-text)] hover:text-[var(--brand-primary)] transition-colors"
            >
              <span className="group-hover:underline underline-offset-4">{guide.title}</span>
              <span aria-hidden="true" className="text-[var(--brand-primary)] shrink-0">→</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
