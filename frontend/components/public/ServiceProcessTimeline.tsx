const PROCESS_STEPS = [
  { num: '01', title: 'Diagnosis', note: 'Free initial check' },
  { num: '02', title: 'Quote & Approval', note: 'Clear upfront estimate' },
  { num: '03', title: 'Repair', note: 'Work starts after OK' },
  { num: '04', title: 'Testing', note: 'Post-service checks' },
  { num: '05', title: 'Delivery', note: 'Handover at desk' },
];

const STEPPER_CLASSES = [
  'relative grid grid-cols-1 sm:grid-cols-5 gap-4 sm:gap-3',
  "before:content-[''] before:absolute before:left-4 before:top-4 before:bottom-4 before:w-px before:bg-[var(--brand-border)]",
  'sm:before:left-6 sm:before:right-6 sm:before:top-4 sm:before:bottom-auto sm:before:w-auto sm:before:h-px',
].join(' ');

/** Responsive step-by-step service workflow infographic (vertical timeline on mobile, 5-stage flow on desktop). */
export function ServiceProcessTimeline() {
  return (
    <section aria-labelledby="service-process-heading" className="bg-white border border-[var(--brand-border)] rounded-xl p-5 sm:p-6">
      <h2 id="service-process-heading" className="text-lg font-bold mb-5 text-[var(--brand-text)]">
        Our Service Process
      </h2>
      <ol className={STEPPER_CLASSES}>
        {PROCESS_STEPS.map((step, idx) => (
          <li
            key={step.num}
            className="relative flex sm:flex-col items-start sm:items-center sm:text-center gap-3 sm:gap-2"
          >
            <span
              className={`relative z-10 w-8 h-8 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 border ${
                idx === PROCESS_STEPS.length - 1
                  ? 'bg-[var(--brand-green)] border-[var(--brand-green)] text-white'
                  : 'bg-white border-[var(--brand-primary)] text-[var(--brand-primary)]'
              }`}
            >
              {step.num}
            </span>
            <div className="min-w-0 pt-0.5 sm:pt-0">
              <span className="text-sm font-bold text-[var(--brand-text)] block leading-snug">{step.title}</span>
              <span className="text-xs text-[var(--brand-muted)] block">{step.note}</span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
