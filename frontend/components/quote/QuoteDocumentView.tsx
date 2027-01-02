'use client';

import {
  QUOTE_ITEM_PRICING_STATUS,
  QUOTE_ITEM_TYPE,
  formatInrFromPaise,
  formatQuoteCustomerAddress,
  type AdminQuotationDetail,
} from '@servicedunia/contracts';

export function QuoteDocumentView({ quotation }: { quotation: AdminQuotationDetail }) {
  const company = quotation.companySnapshot;
  const address = formatQuoteCustomerAddress(quotation.customerAddress);

  return (
    <section className="bg-white border border-[var(--brand-border)] rounded-xl p-4 sm:p-6 space-y-4 print:border-none print:p-0">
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

      <div className="bg-[var(--brand-surface-subtle)] p-3 rounded-lg text-xs">
        <div className="hidden sm:grid sm:grid-cols-2 gap-3 print:grid print:grid-cols-2">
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
        <div className="sm:hidden print:hidden space-y-1">
          <p className="font-semibold text-[var(--brand-text)]">Customer: {quotation.customerName}</p>
          {(address || quotation.customerPhone || quotation.customerEmail) && (
            <details>
              <summary className="sd-compact inline-flex min-h-[36px] cursor-pointer items-center font-semibold text-[var(--brand-primary)]">
                Contact &amp; address details
              </summary>
              <div className="space-y-0.5 pt-1 text-[var(--brand-muted)]">
                {quotation.customerPhone && <p>Phone: {quotation.customerPhone}</p>}
                {quotation.customerEmail && <p>Email: {quotation.customerEmail}</p>}
                {address && <p className="whitespace-pre-line">{address}</p>}
              </div>
            </details>
          )}
        </div>
      </div>

      <ul className="divide-y divide-[var(--brand-border-subtle)] border-y border-[var(--brand-border)] sm:hidden print:hidden">
        {quotation.items.map((item, idx) => (
          <li key={item.id} className="py-2.5 text-xs space-y-1">
            <div className="flex items-start justify-between gap-2">
              <span className="font-semibold text-[var(--brand-text)]">
                {idx + 1}. {item.productName}{item.itemType === QUOTE_ITEM_TYPE.UNLISTED ? ' [Unlisted]' : ''}
              </span>
              <span className="font-bold tabular-nums shrink-0 text-[var(--brand-text)]">
                {item.pricingStatus === QUOTE_ITEM_PRICING_STATUS.QUOTED ? formatInrFromPaise(item.lineTotalPaise) : '—'}
              </span>
            </div>
            <div className="flex justify-between gap-2 text-[11px] text-[var(--brand-muted)]">
              <span>{item.quantity} {item.unit}</span>
              <span>
                {item.pricingStatus === QUOTE_ITEM_PRICING_STATUS.QUOTED
                  ? `Net ${formatInrFromPaise(item.finalUnitPricePaise)}`
                  : item.pricingStatus === QUOTE_ITEM_PRICING_STATUS.NOT_AVAILABLE ? 'Not Available' : 'Price Awaited'}
              </span>
            </div>
          </li>
        ))}
      </ul>

      <div className="hidden sm:block print:block overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <caption className="visually-hidden">Quotation line items and totals</caption>
          <thead>
            <tr className="border-b-2 border-[var(--brand-border-strong)] bg-[var(--brand-surface-subtle)] text-left text-[var(--brand-muted)] uppercase">
              <th className="py-2 px-2.5">#</th>
              <th className="py-2 px-2.5">Item &amp; Specifications</th>
              <th className="py-2 px-2 text-center">Qty</th>
              <th className="py-2 px-2.5 text-right">Unit Rate</th>
              <th className="py-2 px-2.5 text-right">Discount</th>
              <th className="py-2 px-2.5 text-right">Net Price</th>
              <th className="py-2 px-2.5 text-right">Line Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--brand-border-subtle)]">
            {quotation.items.map((item, idx) => (
              <tr key={item.id}>
                <td className="py-2 px-2.5 font-mono text-[var(--brand-muted)]">{idx + 1}</td>
                <td className="py-2 px-2.5">
                  <div className="font-semibold text-[var(--brand-text)]">
                    {item.productName}{item.itemType === QUOTE_ITEM_TYPE.UNLISTED ? ' [Unlisted]' : ''}
                  </div>
                  {(item.variantModel || item.sku || item.requestedSpecs) && (
                    <div className="text-[11px] text-[var(--brand-muted)]">{[item.variantModel, item.sku, item.requestedSpecs].filter(Boolean).join(' · ')}</div>
                  )}
                </td>
                <td className="py-2 px-2 text-center tabular-nums whitespace-nowrap">{item.quantity} {item.unit}</td>
                {item.pricingStatus === QUOTE_ITEM_PRICING_STATUS.QUOTED ? (
                  <>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums">{formatInrFromPaise(item.offerPricePaise || item.mrpPaise)}</td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums text-[var(--brand-success)]">{item.discountAmountPaise > 0 ? `-${formatInrFromPaise(item.discountAmountPaise)}` : '—'}</td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums">{formatInrFromPaise(item.finalUnitPricePaise)}</td>
                    <td className="py-2 px-2.5 text-right font-mono font-bold tabular-nums">{formatInrFromPaise(item.lineTotalPaise)}</td>
                  </>
                ) : (
                  <td colSpan={4} className="py-2 px-2.5 text-right font-semibold text-[var(--brand-warning)]">
                    {item.pricingStatus === QUOTE_ITEM_PRICING_STATUS.NOT_AVAILABLE ? 'Not Available' : 'Price Awaited'}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="border-t border-[var(--brand-border)] pt-3 flex flex-col items-end gap-1 text-xs">
        <div className="flex justify-between w-full max-w-xs text-[var(--brand-muted)]"><span>Subtotal</span><span className="tabular-nums font-medium">{formatInrFromPaise(quotation.subtotalPaise)}</span></div>
        {quotation.discountTotalPaise > 0 && <div className="flex justify-between w-full max-w-xs text-[var(--brand-success)]"><span>Total Savings</span><span className="tabular-nums font-medium">-{formatInrFromPaise(quotation.discountTotalPaise)}</span></div>}
        <div className="flex justify-between w-full max-w-xs text-sm font-bold text-[var(--brand-text)] pt-1 border-t border-[var(--brand-border-subtle)]">
          <span>Grand Total</span>
          <span className="tabular-nums">{formatInrFromPaise(quotation.grandTotalPaise)}</span>
        </div>
      </div>
      {company?.quotationTerms && <p className="text-[11px] text-[var(--brand-muted)] border-t border-[var(--brand-border-subtle)] pt-2">Terms: {company.quotationTerms}</p>}
    </section>
  );
}
