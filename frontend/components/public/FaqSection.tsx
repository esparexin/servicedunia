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
    <section className="border-t border-[var(--brand-border)] pt-6 space-y-3">
      <h2 className="text-lg sm:text-xl font-bold text-[var(--brand-text)]">{title}</h2>
      <div className="divide-y divide-[var(--brand-border)]">
        {valid.map((faq) => (
          <details key={faq.question} className="group py-3">
            <summary className="min-h-[44px] flex items-center justify-between gap-3 font-semibold text-[var(--brand-text)] cursor-pointer text-sm sm:text-base list-none">
              <span>{faq.question}</span>
              <span className="text-[var(--brand-primary)] font-bold shrink-0 group-open:hidden" aria-hidden="true">+</span>
              <span className="text-[var(--brand-primary)] font-bold shrink-0 hidden group-open:inline" aria-hidden="true">−</span>
            </summary>
            <p className="text-[var(--brand-muted)] text-sm sm:text-[15px] pt-1.5 pb-1 leading-relaxed text-pretty">{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
