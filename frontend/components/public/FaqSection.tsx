import type { FaqItemDto } from '@servicedunia/contracts';

export function FaqSection({
  items,
  title = 'Frequently Asked Questions',
}: {
  items?: FaqItemDto[] | null;
  title?: string;
}) {
  const valid = (items || []).filter((faq) => faq.question?.trim() && faq.answer?.trim());
  if (valid.length === 0) return null;

  return (
    <section className="bg-white border border-[var(--brand-border)] rounded-xl p-5 sm:p-6">
      <h2 className="text-lg font-bold text-[var(--brand-text)] mb-3">{title}</h2>
      <div className="divide-y divide-[var(--brand-border)] border-t border-[var(--brand-border)]">
        {valid.map((faq) => (
          <details key={faq.question} className="group py-3">
            <summary className="min-h-[44px] flex items-center justify-between gap-3 font-semibold text-[var(--brand-text)] cursor-pointer text-sm sm:text-base list-none">
              <span>{faq.question}</span>
              <span className="text-[var(--brand-primary)] font-bold shrink-0 group-open:hidden" aria-hidden="true">+</span>
              <span className="text-[var(--brand-primary)] font-bold shrink-0 hidden group-open:inline" aria-hidden="true">−</span>
            </summary>
            <p className="text-[var(--brand-muted)] text-sm pt-1 pb-1.5 leading-relaxed">{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}