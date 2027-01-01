import { ANALYTICS_EVENTS, resolveBusinessSettings } from '@servicedunia/contracts';
import type { SiteSettings } from '@/lib/api';
import { TrackedActionLink } from '@/components/analytics/TrackedActionLink';

export default function WhatsAppButton({ settings, mobileHidden = false }: { settings?: SiteSettings; mobileHidden?: boolean }) {
  const biz = resolveBusinessSettings(settings);

  return (
    <TrackedActionLink
      eventName={ANALYTICS_EVENTS.WHATSAPP_DIAGNOSIS_CLICK}
      placement="floating_fab"
      targetType="whatsapp"
      href={biz.whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Talk to a Technician on WhatsApp"
      className={[
        'fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-50',
        'bg-[var(--brand-green)] hover:bg-[var(--brand-green-hover)] text-white',
        'p-3 sm:px-4 sm:py-2.5 rounded-full shadow-sm hover:shadow-md transition-all',
        mobileHidden ? 'hidden md:inline-flex' : 'inline-flex',
        'items-center justify-center gap-2 min-h-[44px] min-w-[44px] font-semibold text-xs sm:text-sm',
      ].join(' ')}
    >
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.898-4.45 9.898-9.892 0-2.64-1.028-5.122-2.894-6.988-1.866-1.866-4.349-2.894-6.988-2.894-5.451 0-9.899 4.453-9.899 9.896 0 1.706.502 3.321 1.455 4.88l-1.099 4.02 4.135-1.084zm7.553-6.735c-.413-.207-2.446-1.206-2.825-1.344-.379-.138-.656-.207-.932.207-.276.414-1.07 1.344-1.31 1.62-.241.276-.483.31-.896.103-.414-.207-1.747-.645-3.327-2.053-1.23-1.096-2.064-2.454-2.305-2.868-.241-.414-.026-.64.181-.846.186-.184.413-.483.62-.724.207-.241.276-.414.414-.69.138-.276.069-.517-.034-.724-.103-.207-.932-2.247-1.276-3.076-.334-.805-.675-.695-.932-.705-.241-.01-.518-.01-.794-.01-.276 0-.724.103-1.103.517-.379.414-1.448 1.414-1.448 3.448 0 2.034 1.483 4.001 1.69 4.276.207.276 2.913 4.445 7.054 6.236 3.313 1.432 3.896 1.144 4.606 1.058.71-.086 2.446-.998 2.791-1.964.345-.966.345-1.792.241-1.964-.103-.172-.379-.276-.793-.483z" />
      </svg>
      <span className="sr-only sm:not-sr-only">Talk to a Technician</span>
    </TrackedActionLink>
  );
}
