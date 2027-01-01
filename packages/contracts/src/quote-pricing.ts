import { z } from 'zod';
import { PRICING_DISCOUNT_TYPES, type PricingDiscountType } from './quote-enums.js';

const DISCOUNT_TYPE_VALUES = Object.values(PRICING_DISCOUNT_TYPES) as [
  PricingDiscountType,
  ...PricingDiscountType[],
];

export const pricingDiscountTypeSchema = z.enum(DISCOUNT_TYPE_VALUES);

export const quoteOptionalPricingShape = {
  mrpPaise: z.number().int().nonnegative().optional(),
  offerPricePaise: z.number().int().nonnegative().optional(),
  discountType: pricingDiscountTypeSchema.optional(),
  discountValue: z.number().int().nonnegative().optional(),
};

export const pricingInputSchema = z
  .object({
    mrpPaise: z.number().int().nonnegative(),
    offerPricePaise: z.number().int().nonnegative(),
    discountType: pricingDiscountTypeSchema.default(PRICING_DISCOUNT_TYPES.NONE),
    discountValue: z.number().int().nonnegative().default(0),
    quantity: z.number().int().positive().default(1),
  })
  .strict()
  .refine((data) => data.mrpPaise === 0 || data.offerPricePaise <= data.mrpPaise, {
    message: 'Offer price cannot exceed MRP',
    path: ['offerPricePaise'],
  })
  .refine((data) => data.discountType !== 'none' || data.discountValue === 0, {
    message: 'Discount value must be 0 when discount type is none',
    path: ['discountValue'],
  })
  .refine((data) => data.discountType !== 'fixed' || data.discountValue <= data.offerPricePaise, {
    message: 'Fixed discount amount cannot exceed offer price',
    path: ['discountValue'],
  })
  .refine((data) => data.discountType !== 'percentage' || data.discountValue <= 10000, {
    message: 'Percentage discount cannot exceed 100% (10,000 basis points)',
    path: ['discountValue'],
  });

export const pricingResultSchema = z
  .object({
    mrpPaise: z.number().int().nonnegative(),
    offerPricePaise: z.number().int().nonnegative(),
    discountType: pricingDiscountTypeSchema,
    discountValue: z.number().int().nonnegative(),
    discountAmountPaise: z.number().int().nonnegative(),
    finalUnitPricePaise: z.number().int().nonnegative(),
    quantity: z.number().int().positive(),
    lineTotalPaise: z.number().int().nonnegative(),
    savingsAgainstMrpPaise: z.number().int().nonnegative(),
  })
  .strict();

export type QuotePricingInput = z.infer<typeof pricingInputSchema>;
export type QuotePricingResult = z.infer<typeof pricingResultSchema>;

/**
 * Authoritative integer-paise pricing & rounding calculation shared by API and UI previews.
 * Percentage discounts are expressed in basis points (10,000 = 100%).
 */
export function calculateQuotePricing(rawInput: QuotePricingInput): QuotePricingResult {
  const input = pricingInputSchema.parse(rawInput);
  const base = input.offerPricePaise;
  let discountAmountPaise = 0;

  if (input.discountType === 'fixed') {
    discountAmountPaise = input.discountValue;
  } else if (input.discountType === 'percentage') {
    discountAmountPaise = Math.round((base * input.discountValue) / 10000);
  }

  discountAmountPaise = Math.min(discountAmountPaise, base);
  const finalUnitPricePaise = Math.max(0, base - discountAmountPaise);
  const lineTotalPaise = finalUnitPricePaise * input.quantity;
  const savingsPerUnit = input.mrpPaise > 0 ? Math.max(0, input.mrpPaise - finalUnitPricePaise) : 0;
  const savingsAgainstMrpPaise = savingsPerUnit * input.quantity;

  return {
    mrpPaise: input.mrpPaise,
    offerPricePaise: input.offerPricePaise,
    discountType: input.discountType,
    discountValue: input.discountValue,
    discountAmountPaise,
    finalUnitPricePaise,
    quantity: input.quantity,
    lineTotalPaise,
    savingsAgainstMrpPaise,
  };
}

export interface CurrencyFormatOptions {
  currency?: string;
  locale?: string;
  maximumFractionDigits?: number;
}

export function formatCurrencyFromPaise(
  paise: number,
  options: CurrencyFormatOptions = {},
): string {
  const { currency = 'INR', locale = 'en-IN', maximumFractionDigits = 2 } = options;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits,
  }).format(paise / 100);
}

/** Formats integer paise into a two-decimal rupee string without a currency symbol. */
export function formatPaiseDecimal(paise: number): string {
  return (paise / 100).toFixed(2);
}

/** Formats integer paise as an exact two-decimal INR label (`₹X.YY`). */
export function formatInrFromPaise(paise: number): string {
  return `₹${formatPaiseDecimal(paise)}`;
}

/** Formats integer paise into a numeric string suitable for rupee form inputs. */
export function paiseToRupeeInput(paise: number, blankIfZero = true): string {
  return paise > 0 || !blankIfZero ? formatPaiseDecimal(paise) : '';
}

/** Converts a rupee amount into integer paise (returns NaN for non-numeric strings). */
export function rupeesToPaise(input: string | number): number {
  if (typeof input === 'number') {
    return Number.isFinite(input) ? Math.round(input * 100) : NaN;
  }
  const trimmed = input.trim();
  if (!trimmed) return NaN;
  const numeric = Number(trimmed);
  return Number.isFinite(numeric) ? Math.round(numeric * 100) : NaN;
}

export const quotationTaxPreferenceSchema = z
  .object({
    isTaxInclusive: z.boolean(),
  })
  .strict();

export type QuotationTaxPreference = z.infer<typeof quotationTaxPreferenceSchema>;
