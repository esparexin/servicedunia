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
