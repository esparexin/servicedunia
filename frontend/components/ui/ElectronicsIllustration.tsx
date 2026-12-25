export type IllustrationKind = 'not-found' | 'expired' | 'offline' | 'forbidden' | 'server';

export function ElectronicsIllustration({ kind = 'server' }: { kind?: IllustrationKind }) {
  const accent = kind === 'expired' || kind === 'forbidden' ? '#92400E' : 'var(--brand-green)';

  return (
    <svg
      className="w-24 h-24 mx-auto"
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
    >
      <rect x="14" y="18" width="68" height="46" rx="8" fill="var(--brand-primary-light)" stroke="var(--brand-primary)" strokeWidth="2.5" />
      <path d="M8 70h80" stroke="var(--brand-primary)" strokeWidth="3" strokeLinecap="round" />
      <path d="M32 64v6M64 64v6" stroke="var(--brand-primary)" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="34" y="30" width="28" height="22" rx="4" fill="#FFFFFF" stroke="var(--brand-secondary)" strokeWidth="2" />
      <path d="M26 36h8M26 46h8M62 36h8M62 46h8M44 24v6M52 24v6" stroke="var(--brand-secondary)" strokeWidth="2" strokeLinecap="round" />
      {kind === 'not-found' && (
        <path d="M43 37l10 10M53 37L43 47" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
      )}
      {kind === 'expired' && (
        <path d="M48 35v7l4 3" stroke={accent} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {kind === 'offline' && (
        <path d="M41 44l5-5m5 5l4-4M40 37l16 14" stroke={accent} strokeWidth="2.3" strokeLinecap="round" />
      )}
      {kind === 'forbidden' && (
        <path d="M44 41v-3a4 4 0 018 0v3m-10 0h12v8H42v-8z" stroke={accent} strokeWidth="2.1" strokeLinejoin="round" />
      )}
      {kind === 'server' && (
        <path d="M40 42h4l2.5-5 3 10 2.5-5H56" stroke={accent} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
      )}
      <circle cx="76" cy="24" r="7" fill={accent} />
      <path d="M76 20.5v4m0 2.5h.01" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
