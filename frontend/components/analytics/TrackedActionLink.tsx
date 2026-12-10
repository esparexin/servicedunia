'use client';

import type { AnchorHTMLAttributes, ReactNode } from 'react';
import type { AnalyticsEventName } from '@servicedunia/contracts';
import { trackConversionEvent } from '@/lib/analytics';

export interface TrackedActionLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  eventName: AnalyticsEventName;
  placement: string;
  targetType?: string;
  children: ReactNode;
}

/** Public conversion-tracked anchor (WhatsApp diagnosis, phone call, Google Maps) emitting zero PII. */
export function TrackedActionLink({
  eventName,
  placement,
  targetType,
  onClick,
  children,
  ...rest
}: TrackedActionLinkProps) {
  return (
    <a
      onClick={(e) => {
        trackConversionEvent(eventName, { placement, target: targetType });
        onClick?.(e);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
