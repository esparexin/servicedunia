const {
  BUSINESS_SETTINGS,
  QUOTE_ITEM_PRICING_STATUS,
  QUOTE_ITEM_TYPE,
  formatQuoteCustomerAddress,
} = require('@servicedunia/contracts');

const HELVETICA_ASCII_WIDTHS = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
  1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
  333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
  556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
];

const PDF_PRINTABLE_WIDTH_PT = 505;
const PDF_FONT_SIZE_PT = 10;

const formatPaiseDecimal = (paise) => {
  const numeric = Number(paise) || 0;
  const rupees = Math.floor(numeric / 100);
  const rem = Math.abs(numeric % 100);
  return `${rupees}.${String(rem).padStart(2, '0')}`;
};
const formatMoney = (paise) => `INR ${formatPaiseDecimal(paise)}`;

function measureWidthPt(text) {
  let units = 0;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    units += code >= 32 && code <= 126 ? (HELVETICA_ASCII_WIDTHS[code - 32] ?? 556) : 556;
  }
  return (units * PDF_FONT_SIZE_PT) / 1000;
}

function sanitizePdfChars(input) {
  return String(input || '')
    .replaceAll('\u20B9', 'Rs. ')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replaceAll('\u00A0', ' ')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, ' ');
}

function normalizePdfText(input, indicateUnsupported = false) {
  const raw = String(input || '');
  const hasUnsupported = [...raw].some((ch) => {
    const c = ch.charCodeAt(0);
    return c > 0x024f && !(c >= 0x2000 && c <= 0x20cf);
  });
  const cleaned = sanitizePdfChars(raw)
    .replace(/\s+/g, ' ')
    .replace(/\s+([,;:.])/g, '$1')
    .replace(/,\s*,+/g, ',')
    .replace(/^[,;:\s]+/, '')
    .trim();
  if (indicateUnsupported && hasUnsupported) {
    return cleaned
      ? `${cleaned} [Non-Latin text omitted - use Web/Print]`
      : '[Non-Latin text omitted - use Web/Print]';
  }
  return cleaned;
}

function escapePdfText(input) {
  return sanitizePdfChars(input).replaceAll('\\', '\\\\').replaceAll('(', '\\(').replaceAll(')', '\\)');
}

function wrapPdfLine(text, maxWidthPt = PDF_PRINTABLE_WIDTH_PT, indicateUnsupported = false) {
  const clean = normalizePdfText(text, indicateUnsupported);
  if (!clean) return [];
  const lines = [];
  let rem = clean;
  while (rem.length > 0) {
    if (measureWidthPt(rem) <= maxWidthPt) {
      lines.push(rem);
      break;
    }
    let units = 0;
    let lastSpace = -1;
    let split = rem.length;
    const limit = (maxWidthPt * 1000) / PDF_FONT_SIZE_PT;
    for (let i = 0; i < rem.length; i += 1) {
      const c = rem.charCodeAt(i);
      units += c >= 32 && c <= 126 ? (HELVETICA_ASCII_WIDTHS[c - 32] ?? 556) : 556;
      if (units > limit) {
        split = lastSpace > 0 ? lastSpace : Math.max(1, i);
        break;
      }
      if (rem[i] === ' ') lastSpace = i;
    }
    lines.push(rem.slice(0, split).trimEnd());
    rem = rem.slice(split).trimStart();
  }
  return lines;
}

function buildQuotationPdfLines(q) {
  const company = q.companySnapshot || null;
  const divider = '------------------------------------------------------------------------';
  const revLabel = q.revisionNumber > 0 ? `   Rev: #${q.revisionNumber}` : '';
  const hasAwaited = (q.items || []).some((i) => i.pricingStatus === QUOTE_ITEM_PRICING_STATUS.PRICE_AWAITED);
  const contactParts = [company?.contactEmail, company?.contactPhone].filter(Boolean).join(' ');
  const lines = [
    `${company?.companyName || BUSINESS_SETTINGS.brandName} - OFFICIAL QUOTATION`,
    ...(company?.tradingName ? wrapPdfLine(company.tradingName) : []),
    ...(company?.registeredAddress ? wrapPdfLine(company.registeredAddress.slice(0, 240)) : []),
    ...(company?.gstin ? [`GSTIN: ${company.gstin}`] : []),
    ...(contactParts ? wrapPdfLine(`Contact: ${contactParts}`) : []),
    ...(company?.websiteUrl ? wrapPdfLine(`Web: ${company.websiteUrl}`) : []),
    divider,
    `Reference: ${q.referenceNumber}   Status: ${String(q.status || '').toUpperCase()}${revLabel}`,
    `Date: ${new Date(q.updatedAt || q.createdAt).toISOString().slice(0, 10)}`,
    ...(hasAwaited && q.expectedResponseText ? wrapPdfLine(`Expected Response: ${q.expectedResponseText}`) : []),
    ...wrapPdfLine(`Customer: ${normalizePdfText(q.customerName, true)}`, PDF_PRINTABLE_WIDTH_PT),
    ...(q.customerEmail ? [`Email: ${q.customerEmail}`] : []),
    ...(q.customerPhone ? [`Phone: ${q.customerPhone}`] : []),
  ];

  const addrText = formatQuoteCustomerAddress(q.customerAddress);
  if (addrText) {
    const rawAddr = addrText.split('\n').map((s) => s.trim()).filter(Boolean);
    lines.push(...wrapPdfLine(`Quotation / Site Address: ${normalizePdfText(rawAddr[0], true)}`));
    for (const part of rawAddr.slice(1)) lines.push(...wrapPdfLine(`  ${normalizePdfText(part, true)}`));
  }
  lines.push(divider, 'Items:');
  (q.items || []).forEach((item, idx) => {
    const variant = item.variantModel ? ` (${item.variantModel})` : '';
    const unlisted = item.itemType === QUOTE_ITEM_TYPE.UNLISTED ? ' [Unlisted]' : '';
    const price =
      item.pricingStatus === QUOTE_ITEM_PRICING_STATUS.PRICE_AWAITED
        ? 'Price Awaited'
        : item.pricingStatus === QUOTE_ITEM_PRICING_STATUS.NOT_AVAILABLE
          ? 'Not Available (Excluded)'
          : `Unit: ${formatMoney(item.finalUnitPricePaise)} | Total: ${formatMoney(item.lineTotalPaise)}`;
    lines.push(
      ...wrapPdfLine(
        `${idx + 1}. ${normalizePdfText(item.productName, true)}${variant}${unlisted} | Qty: ${item.quantity} ${item.unit} | ${price}`,
      ),
    );
  });
  lines.push(divider, `Subtotal: ${formatMoney(q.subtotalPaise)}`);
  if (q.discountTotalPaise > 0) lines.push(`Savings: -${formatMoney(q.discountTotalPaise)}`);
  lines.push(`Grand Total: ${formatMoney(q.grandTotalPaise)}`);
  if (company?.quotationTerms) lines.push(divider, ...wrapPdfLine(`Terms: ${company.quotationTerms.slice(0, 320)}`));
  return lines;
}

function renderQuotationPdf(quotation) {
  const allLines = buildQuotationPdfLines(quotation);
  const pageChunks = [];
  for (let i = 0; i < allLines.length; i += 48) pageChunks.push(allLines.slice(i, i + 48));
  if (pageChunks.length === 0) pageChunks.push([]);

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    `2 0 obj\n<< /Type /Pages /Kids [${pageChunks.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}] /Count ${pageChunks.length} >>\nendobj\n`,
    '3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];
  pageChunks.forEach((lines, idx) => {
    const pageObjId = 4 + idx * 2;
    const contentObjId = pageObjId + 1;
    const ops = [
      'BT',
      '/F1 10 Tf',
      '40 790 Td',
      '14 TL',
      ...lines.map((line, i) => (i === 0 ? `(${escapePdfText(line)}) Tj` : `T* (${escapePdfText(line)}) Tj`)),
      'ET',
    ].join('\n');
    objects.push(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${contentObjId} 0 R /Resources << /Font << /F1 3 0 R >> >> >>\nendobj\n`,
    );
    objects.push(
      `${contentObjId} 0 obj\n<< /Length ${Buffer.byteLength(ops, 'utf8')} >>\nstream\n${ops}\nendstream\nendobj\n`,
    );
  });

  let body = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(body, 'utf8'));
    body += obj;
  }
  const xrefStart = Buffer.byteLength(body, 'utf8');
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return Buffer.from(body + xref + trailer, 'utf8');
}

module.exports = { renderQuotationPdf };
