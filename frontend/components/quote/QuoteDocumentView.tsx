'use client';

import {
  QUOTE_ITEM_PRICING_STATUS,
  QUOTE_ITEM_TYPE,
  formatInrFromPaise,
  formatQuoteCustomerAddress,
  type AdminQuotationDetail,
} from '@servicedunia/contracts';

interface QuoteDocumentViewProps {
  quotation: AdminQuotationDetail;
}

export function QuoteDocumentView({ quotation }: QuoteDocumentViewProps) {
  const company = quotation.companySnapshot;
  const address = formatQuoteCustomerAddress(quotation.customerAddress);

  return (
    <section className="bg-white border border-[var(--brand-border)] rounded-xl p-4 sm:p-5 space-y-4 print:border-none print:p-0">
      <div className="flex flex-wrap justify-between gap-3 border-b border-[var(--brand-border)] pb-3">
        <div className="space-y-0.5 text-xs">
          <h3 className="text-sm sm:text-base font-bold text-[var(--brand-text)]">
            {company?.companyName || 'ServiceDunia'} — Quotation #{quotation.referenceNumber}
          </h3>
          {company?.registeredAddress && <p className="text-[var(--brand-muted)]">{company.registeredAddress}</p>}
          {company?.gstin && <p className="text-[var(--brand-muted)] font-medium">GSTIN: {company.gstin}</p>}
        </div>
        <div className="text-xs text-[var(--brand-muted)] sm:text-right space-y-0.5">
          <p className="font-semibold text-[var(--brand-text)] uppercase">
            Status: {quotation.status} {quotation.revisionNumber > 0 ? `(Rev #${quotation.revisionNumber})` : ''}
          </p>
          <p>Date: {new Date(quotation.updatedAt || quotation.createdAt).toLocaleDateString('en-IN')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[var(--brand-surface-subtle)] p-3 rounded-lg">
        <div className="space-y-0.5">
          <p className="font-semibold text-[var(--brand-text)]">Customer: {quotation.customerName}</p>
          {quotation.customerPhone && <p className="text-[var(--brand-muted)]">Phone: {quotation.customerPhone}</p>}
          {quotation.customerEmail && <p className="text-[var(--brand-muted)]">Email: {quotation.customerEmail}</p>}
        </div>
        {address && (
          <div className="space-y-0.5">
            <p className="font-semibold text-[var(--brand-text)]">Site / Delivery Address</p>
            <p className="text-[var(--brand-muted)] whitespace-pre-line">{address}</p>
          </div>
        )}
      </div>

      <div tabIndex={0} role="region" aria-label={`Quotation items for ${quotation.referenceNumber}`} className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <caption className="visually-hidden">Quotation line items and totals</caption>
          <thead>
            <tr className="border-b border-[var(--brand-border)] text-left text-[var(--brand-muted)]">
              <th className="py-2 pr-3 font-semibold">Item</th>
              <th className="py-2 px-2 font-semibold text-right">Qty</th>
              <th className="py-2 px-2 font-semibold text-right">Unit Price</th>
              <th className="py-2 pl-2 font-semibold text-right">Line Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--brand-border-subtle)]">
            {quotation.items.map((item) => (
              <tr key={item.id}>
                <td className="py-2 pr-3">
                  <div className="font-semibold text-[var(--brand-text)]">
                    {item.productName}
                    {item.itemType === QUOTE_ITEM_TYPE.UNLISTED && (
                      <span className="ml-1 text-[11px] font-medium text-[var(--brand-muted)]">[Unlisted]</span>
                    )}
                  </div>
                  {(item.variantModel || item.sku || item.requestedSpecs) && (
                    <div className="text-[11px] text-[var(--brand-muted)]">
                      {[item.variantModel, item.sku, item.requestedSpecs].filter(Boolean).join(' · ')}
                    </div>
                  )}
                </td>
                <td className="py-2 px-2 text-right tabular-nums whitespace-nowrap">
                  {item.quantity} {item.unit}
                </td>
                <td className="py-2 px-2 text-right tabular-nums whitespace-nowrap">
                  {item.pricingStatus === QUOTE_ITEM_PRICING_STATUS.QUOTED
                    ? formatInrFromPaise(item.finalUnitPricePaise)
                    : item.pricingStatus === QUOTE_ITEM_PRICING_STATUS.NOT_AVAILABLE
                      ? 'Not Available'
                      : 'Price Awaited'}
                </td>
                <td className="py-2 pl-2 text-right font-semibold tabular-nums whitespace-nowrap">
                  {item.pricingStatus === QUOTE_ITEM_PRICING_STATUS.QUOTED
                    ? formatInrFromPaise(item.lineTotalPaise)
                    : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="border-t border-[var(--brand-border)] pt-3 flex flex-col items-end gap-1 text-xs">
        <div className="flex justify-between w-full max-w-xs text-[var(--brand-muted)]">
          <span>Subtotal</span>
          <span className="tabular-nums font-medium">{formatInrFromPaise(quotation.subtotalPaise)}</span>
        </div>
        {quotation.discountTotalPaise > 0 && (
          <div className="flex justify-between w-full max-w-xs text-[var(--brand-success)]">
            <span>Total Savings</span>
            <span className="tabular-nums font-medium">-{formatInrFromPaise(quotation.discountTotalPaise)}</span>
          </div>
        )}
        <div className="flex justify-between w-full max-w-xs text-sm font-bold text-[var(--brand-text)] pt-1 border-t border-[var(--brand-border-subtle)]">
          <span>Grand Total</span>
          <span className="tabular-nums">{formatInrFromPaise(quotation.grandTotalPaise)}</span>
        </div>
      </div>

      {company?.quotationTerms && (
        <p className="text-[11px] text-[var(--brand-muted)] border-t border-[var(--brand-border-subtle)] pt-2">
          Terms: {company.quotationTerms}
        </p>
      )}
    </section>
  );
}
