'use client';

import Link from 'next/link';
import {
  BUSINESS_SETTINGS,
  ERROR_CODES,
  buildWhatsAppUrl,
  resolveErrorDescriptor,
  type ErrorAudience,
  type ErrorCode,
} from '@servicedunia/contracts';
import { Button } from './Button';
import { ElectronicsIllustration, type IllustrationKind } from './ElectronicsIllustration';

function resolveIllustration(code: ErrorCode): IllustrationKind {
  if (code === ERROR_CODES.NOT_FOUND) return 'not-found';
  if (code === ERROR_CODES.LINK_EXPIRED) return 'expired';
  if (code === ERROR_CODES.NETWORK_ERROR || code === ERROR_CODES.TIMEOUT || code === ERROR_CODES.GATEWAY_TIMEOUT) {
    return 'offline';
  }
  if (code === ERROR_CODES.FORBIDDEN || code === ERROR_CODES.UNAUTHORIZED) return 'forbidden';
  return 'server';
}

export interface ErrorViewProps {
  audience?: ErrorAudience;
  code?: ErrorCode;
  status?: number;
  title?: string;
  message?: string;
  titleTe?: string;
  messageTe?: string;
  primaryHref?: string;
  primaryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
  showWhatsAppSupport?: boolean;
  showPhoneSupport?: boolean;
  onRetry?: () => void;
}

/** Branded ServiceDunia electronics-themed error & recovery view across public, staff, and jobsheet routes. */
export function ErrorView({
  audience = 'public',
  code = ERROR_CODES.INTERNAL_ERROR,
  status,
  title,
  message,
  titleTe,
  messageTe,
  primaryHref,
  primaryLabel,
  secondaryHref,
  secondaryLabel,
  showWhatsAppSupport = audience === 'public',
  showPhoneSupport = audience !== 'staff',
  onRetry,
}: ErrorViewProps) {
  const resolved = resolveErrorDescriptor(code, audience, message, status);
  const displayTitle = title || resolved.title;
  const displayMessage = message || resolved.message;
  const displayTitleTe = audience === 'staff' ? undefined : titleTe || resolved.titleTe;
  const displayMessageTe = audience === 'staff' ? undefined : messageTe || resolved.messageTe;
  const whatsappUrl = buildWhatsAppUrl();

  return (
    <section
      role="region"
      aria-labelledby="sd-error-heading"
      className="min-h-[60vh] flex items-center justify-center section-pad px-4"
    >
      <div className="w-full max-w-lg bg-white border border-[var(--brand-border)] rounded-2xl p-6 sm:p-8 text-center space-y-4">
        <ElectronicsIllustration kind={resolveIllustration(code)} />

        <p className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold tracking-wider uppercase bg-[var(--brand-primary-light)] text-[var(--brand-primary)] border border-[var(--brand-info-border)]">
          {typeof status === 'number' && status > 0 ? `${status} · ` : ''}
          {code.replace(/_/g, ' ')}
        </p>

        <div className="space-y-2">
          <h1 id="sd-error-heading" className="text-2xl sm:text-3xl font-extrabold text-[var(--brand-text)]">
            {displayTitle}
          </h1>
          <p className="text-sm sm:text-base text-[var(--brand-muted)] leading-relaxed">{displayMessage}</p>
          {displayTitleTe && displayMessageTe && (
            <div lang="te" className="pt-2 border-t border-slate-100 text-xs sm:text-sm text-[var(--brand-muted)] space-y-0.5">
              <p className="font-bold text-[var(--brand-text)]">{displayTitleTe}</p>
              <p className="leading-relaxed">{displayMessageTe}</p>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-2.5 pt-2">
          {onRetry && (
            <Button variant="primary" size="lg" onClick={onRetry}>
              Try Again
            </Button>
          )}
          {showWhatsAppSupport && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] px-5 py-3 rounded-lg bg-[var(--brand-green)] hover:bg-[var(--brand-green-hover)] text-white font-semibold text-sm sm:text-base inline-flex items-center justify-center transition-colors"
            >
              WhatsApp Free Diagnosis
            </a>
          )}
          {primaryHref && primaryLabel && (
            <Link
              href={primaryHref}
              className="min-h-[48px] px-5 py-3 rounded-lg border border-[var(--brand-border)] bg-white hover:bg-slate-50 text-[var(--brand-text)] font-semibold text-sm sm:text-base inline-flex items-center justify-center transition-colors"
            >
              {primaryLabel}
            </Link>
          )}
          {secondaryHref && secondaryLabel && (
            <Link
              href={secondaryHref}
              className="min-h-[48px] px-5 py-3 rounded-lg border border-[var(--brand-border)] bg-slate-50 hover:bg-slate-100 text-[var(--brand-primary)] font-semibold text-sm sm:text-base inline-flex items-center justify-center transition-colors"
            >
              {secondaryLabel}
            </Link>
          )}
        </div>

        {showPhoneSupport && (
          <p className="text-xs text-[var(--brand-muted)] pt-1">
            Need immediate support? Call{' '}
            <a href={BUSINESS_SETTINGS.phoneHref} className="font-semibold text-[var(--brand-primary)] hover:underline">
              {BUSINESS_SETTINGS.phoneDisplay}
            </a>
          </p>
        )}
      </div>
    </section>
  );
}
