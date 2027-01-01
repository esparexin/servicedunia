import { z } from 'zod';

export const quoteCustomerAddressSchema = z
  .object({
    line1: z.string().trim().min(1, 'Address line 1 is required').max(200),
    line2: z.string().trim().max(200).nullable().optional(),
    city: z.string().trim().min(1, 'City is required').max(100),
    state: z.string().trim().min(1, 'State is required').max(100),
    postalCode: z.string().trim().min(3, 'Postal code is required').max(20),
    country: z.string().trim().min(1).max(100).default('India'),
    landmark: z.string().trim().max(200).nullable().optional(),
  })
  .strict();

export type QuoteCustomerAddress = z.infer<typeof quoteCustomerAddressSchema>;

export interface QuoteCustomerAddressDraft {
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  landmark: string;
}

export const EMPTY_QUOTE_ADDRESS_DRAFT: QuoteCustomerAddressDraft = {
  line1: '',
  line2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  landmark: '',
};

export function quoteAddressToDraft(
  address?: Partial<QuoteCustomerAddress> | null,
): QuoteCustomerAddressDraft {
  if (!address) return { ...EMPTY_QUOTE_ADDRESS_DRAFT };
  return {
    line1: address.line1 ?? '',
    line2: address.line2 ?? '',
    city: address.city ?? '',
    state: address.state ?? '',
    postalCode: address.postalCode ?? '',
    country: address.country ?? 'India',
    landmark: address.landmark ?? '',
  };
}

export function hasAnyQuoteAddressInput(draft: QuoteCustomerAddressDraft): boolean {
  return Boolean(
    draft.line1.trim() ||
    draft.line2.trim() ||
    draft.city.trim() ||
    draft.state.trim() ||
    draft.postalCode.trim() ||
    draft.landmark.trim(),
  );
}

/** Validates an optional address draft using quoteCustomerAddressSchema when any field is filled. */
export function parseQuoteAddressDraft(draft: QuoteCustomerAddressDraft): {
  address: QuoteCustomerAddress | null;
  fieldErrors: Partial<Record<keyof QuoteCustomerAddressDraft, string>>;
} {
  if (!hasAnyQuoteAddressInput(draft)) {
    return { address: null, fieldErrors: {} };
  }
  const parsed = quoteCustomerAddressSchema.safeParse({
    line1: draft.line1,
    line2: draft.line2.trim() || null,
    city: draft.city,
    state: draft.state,
    postalCode: draft.postalCode,
    country: draft.country.trim() || 'India',
    landmark: draft.landmark.trim() || null,
  });
  if (parsed.success) {
    return { address: parsed.data, fieldErrors: {} };
  }
  const fieldErrors: Partial<Record<keyof QuoteCustomerAddressDraft, string>> = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path[0] as keyof QuoteCustomerAddressDraft | undefined;
    if (key && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return { address: null, fieldErrors };
}

/** Formats a structured quotation/site address without empty fragments. */
export function formatQuoteCustomerAddress(
  address: Partial<QuoteCustomerAddress> | null | undefined,
): string {
  if (!address) return '';
  const lineParts = [address.line1?.trim(), address.line2?.trim()].filter(Boolean);
  const localityParts = [address.city?.trim(), address.state?.trim()].filter(Boolean);
  const postal = address.postalCode?.trim();
  const country = address.country?.trim();
  const landmark = address.landmark?.trim();

  const cityStatePin = [
    localityParts.join(', '),
    postal ? (localityParts.length > 0 ? `- ${postal}` : postal) : '',
  ]
    .filter(Boolean)
    .join(' ');

  return [
    lineParts.join(', '),
    landmark ? `Landmark: ${landmark}` : '',
    [cityStatePin, country].filter(Boolean).join(', '),
  ]
    .filter(Boolean)
    .join('\n');
}
