export const INDIAN_MOBILE_MESSAGES = {
  REQUIRED: 'Mobile number is required',
  MALFORMED: 'Enter digits only (spaces or hyphens allowed)',
  UNSUPPORTED_COUNTRY_CODE: 'Only Indian mobile numbers (+91 or 0 prefix) are supported',
  INVALID_LENGTH: 'Enter a valid 10-digit Indian mobile number (+91 or 0 prefix allowed)',
  INVALID_START: 'Indian mobile numbers must start with 6, 7, 8, or 9',
} as const;

const FORMATTED_PHONE_RE = /^\+?[0-9]+(?:(?: +|-)[0-9]+)*$/;
const INDIAN_MOBILE_10_RE = /^[6-9]\d{9}$/;

export type IndianMobileParseResult =
  | { ok: true; value: string }
  | { ok: false; message: string };

/**
 * Validate and normalize an Indian mobile number to its canonical 10-digit format.
 * Accepts 10-digit numbers starting with 6-9, plus optional +91, 91, or 0 prefixes
 * and single-hyphen or space grouping.
 */
export function parseIndianMobile(raw: string): IndianMobileParseResult {
  const trimmed = String(raw || '').trim();
  if (!trimmed) {
    return { ok: false, message: INDIAN_MOBILE_MESSAGES.REQUIRED };
  }

  if (!FORMATTED_PHONE_RE.test(trimmed)) {
    return { ok: false, message: INDIAN_MOBILE_MESSAGES.MALFORMED };
  }

  const compact = trimmed.replace(/[\s-]+/g, '');

  if (compact.startsWith('+')) {
    if (!compact.startsWith('+91')) {
      return { ok: false, message: INDIAN_MOBILE_MESSAGES.UNSUPPORTED_COUNTRY_CODE };
    }
    const national = compact.slice(3);
    if (national.length !== 10) {
      return { ok: false, message: INDIAN_MOBILE_MESSAGES.INVALID_LENGTH };
    }
    if (!INDIAN_MOBILE_10_RE.test(national)) {
      return { ok: false, message: INDIAN_MOBILE_MESSAGES.INVALID_START };
    }
    return { ok: true, value: national };
  }

  let national = '';
  if (compact.length === 10) {
    national = compact;
  } else if (compact.length === 11 && compact.startsWith('0')) {
    national = compact.slice(1);
  } else if (compact.length === 12 && compact.startsWith('91')) {
    national = compact.slice(2);
  } else {
    return { ok: false, message: INDIAN_MOBILE_MESSAGES.INVALID_LENGTH };
  }

  if (!INDIAN_MOBILE_10_RE.test(national)) {
    return { ok: false, message: INDIAN_MOBILE_MESSAGES.INVALID_START };
  }

  return { ok: true, value: national };
}

/** Normalize a valid Indian mobile number to canonical 10 digits, or null when invalid. */
export function normalizeIndianMobile(raw?: string | null): string | null {
  if (!raw) return null;
  const parsed = parseIndianMobile(raw);
  return parsed.ok ? parsed.value : null;
}

/**
 * Build normalized phone lookup variants for duplicate detection and customer search,
 * covering canonical 10-digit values alongside legacy 91- and 0-prefixed records.
 */
export function getIndianMobileLookupVariants(raw?: string | null): string[] {
  const canonical = normalizeIndianMobile(raw);
  if (canonical) {
    return [canonical, `91${canonical}`, `0${canonical}`];
  }
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return [];

  const variants = [digits];
  if (digits.startsWith('91') && digits.length > 4) {
    variants.push(digits.slice(2));
  } else if (digits.startsWith('0') && digits.length > 3) {
    variants.push(digits.slice(1));
  }
  return Array.from(new Set(variants));
}
