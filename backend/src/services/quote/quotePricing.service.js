const {
  PRICING_DISCOUNT_TYPES,
  QUOTE_ITEM_PRICING_STATUS,
  QUOTE_ITEM_TYPE,
  calculateQuotePricing,
} = require('@servicedunia/contracts');

function resolveEffectivePricing(product, variant) {
  const mrpPaise = variant?.mrpPaise ?? product.mrpPaise ?? 0;
  const offerPricePaise = variant?.offerPricePaise ?? product.offerPricePaise ?? 0;
  const discountType = variant?.discountType ?? product.discountType ?? PRICING_DISCOUNT_TYPES.NONE;
  const discountValue = variant?.discountValue ?? product.discountValue ?? 0;
  return { mrpPaise, offerPricePaise, discountType, discountValue };
}

function buildUnlistedLine(item) {
  return {
    productId: null,
    variantId: null,
    itemType: QUOTE_ITEM_TYPE.UNLISTED,
    pricingStatus: QUOTE_ITEM_PRICING_STATUS.PRICE_AWAITED,
    productName: item.productName.trim(),
    productSlug: 'unlisted',
    variantModel: item.variantModel?.trim() || null,
    ...(item.requestedSpecs?.trim() ? { requestedSpecs: item.requestedSpecs.trim() } : {}),
    sku: null,
    unit: item.unit?.trim() || 'piece',
    quantity: item.quantity,
    mrpPaise: 0,
    offerPricePaise: 0,
    discountType: PRICING_DISCOUNT_TYPES.NONE,
    discountValue: 0,
    discountAmountPaise: 0,
    finalUnitPricePaise: 0,
    lineTotalPaise: 0,
  };
}

function calculateQuotationLines(items, productMap) {
  const lines = [];
  for (const item of items) {
    if (item.itemType === QUOTE_ITEM_TYPE.UNLISTED) {
      lines.push(buildUnlistedLine(item));
      continue;
    }
    const product = productMap.get(String(item.productId));
    if (!product) {
      throw Object.assign(new Error(`Selected product ${item.productId} is unavailable`), { status: 400 });
    }
    let variant = null;
    if (item.variantId) {
      variant = (product.variants || []).find((v) => String(v._id) === String(item.variantId)) || null;
      if (!variant) {
        throw Object.assign(new Error(`Selected variant ${item.variantId} is invalid`), { status: 400 });
      }
    }
    const effective = resolveEffectivePricing(product, variant);
    const hasConfiguredPrice = effective.offerPricePaise > 0;
    const calc = hasConfiguredPrice
      ? calculateQuotePricing({ ...effective, quantity: item.quantity })
      : null;
    const isPriced = calc && calc.finalUnitPricePaise > 0;
    lines.push({
      productId: product._id,
      variantId: variant ? variant._id : null,
      itemType: QUOTE_ITEM_TYPE.CATALOGUE,
      pricingStatus: isPriced ? QUOTE_ITEM_PRICING_STATUS.QUOTED : QUOTE_ITEM_PRICING_STATUS.PRICE_AWAITED,
      productName: product.name,
      productSlug: product.slug,
      variantModel: variant?.model || product.model || null,
      sku: variant?.sku || null,
      unit: product.unit || 'piece',
      quantity: item.quantity,
      mrpPaise: isPriced ? calc.mrpPaise : 0,
      offerPricePaise: isPriced ? calc.offerPricePaise : 0,
      discountType: isPriced ? calc.discountType : PRICING_DISCOUNT_TYPES.NONE,
      discountValue: isPriced ? calc.discountValue : 0,
      discountAmountPaise: isPriced ? calc.discountAmountPaise : 0,
      finalUnitPricePaise: isPriced ? calc.finalUnitPricePaise : 0,
      lineTotalPaise: isPriced ? calc.lineTotalPaise : 0,
    });
  }
  return lines;
}

function sumQuotedTotals(lines) {
  let subtotalPaise = 0;
  let discountTotalPaise = 0;
  for (const line of lines) {
    if (line.pricingStatus !== QUOTE_ITEM_PRICING_STATUS.QUOTED) continue;
    subtotalPaise += Number(line.lineTotalPaise) || 0;
    discountTotalPaise += (Number(line.discountAmountPaise) || 0) * (Number(line.quantity) || 1);
  }
  return { subtotalPaise, discountTotalPaise, grandTotalPaise: subtotalPaise };
}

module.exports = {
  calculateQuotationLines,
  resolveEffectivePricing,
  sumQuotedTotals,
};
