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
          <details key={faq.question} className="py-3.5">
            <summary className="font-semibold text-[var(--brand-text)] cursor-pointer text-sm sm:text-base">{faq.question}</summary>
            <p className="text-[var(--brand-muted)] text-sm mt-2 leading-relaxed">{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}