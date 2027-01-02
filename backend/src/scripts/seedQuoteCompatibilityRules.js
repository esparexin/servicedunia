const { CONTENT_STATUS } = require('@servicedunia/contracts');
const { connectDB, disconnectDB } = require('../config/db');
const QuoteCompatibilityRule = require('../models/quoteCompatibilityRule.model');
const { markRulesInitialized } = require('../services/quote/quoteCompatibilityRules.service');

const DEFAULT_SMART_QUOTE_RULES = [
  {
    name: 'Recorder Channel Capacity Check',
    slug: 'recorder-channel-capacity',
    ruleType: 'capacity_check',
    sourceCategorySlugs: ['dvr-nvr-xvr', 'dvr-recorders', 'nvr-recorders', 'xvr-recorders'],
    targetCategorySlug: 'cctv-cameras',
    sourceConditions: [],
    exclusionConditions: [{ attributeSlug: 'camera-connectivity', operator: 'in', value: ['wi-fi', 'sim-4g-5g', 'wi-fi-sim'] }],
    targetConditions: [],
    capacityAttributeSlug: 'channels',
    quantityMode: 'fixed',
    quantityRatio: 1,
    quantityMin: 1,
    requirement: 'essential',
    priority: 950,
    customerTitle: 'Recorder channel capacity check',
    customerMessage: '{targetQty} wired cameras exceed your {capacity}-channel recorder capacity by {qty} channel(s). Upgrade recorder channels or adjust quantities.',
  },
  {
    name: 'Analog Camera Resolution vs Recorder Limit',
    slug: 'camera-resolution-vs-recorder-limit',
    ruleType: 'compatibility_check',
    sourceCategorySlugs: ['cctv-cameras', 'bullet-cameras', 'dome-cameras', 'ptz-wifi-4g-cameras'],
    targetCategorySlug: 'dvr-nvr-xvr',
    sourceConditions: [{ attributeSlug: 'resolution', operator: 'exists' }],
    exclusionConditions: [{ attributeSlug: 'camera-connectivity', operator: 'in', value: ['wi-fi', 'sim-4g-5g', 'wi-fi-sim'] }],
    targetConditions: [{ attributeSlug: 'max-resolution-supported', operator: 'exists' }],
    compareAttributeSlug: 'resolution',
    compareTargetAttributeSlug: 'max-resolution-supported',
    compareOperator: 'lte',
    quantityMode: 'fixed',
    quantityRatio: 1,
    quantityMin: 1,
    requirement: 'warning',
    priority: 920,
    customerTitle: 'Camera resolution exceeds recorder support',
    customerMessage: 'One or more selected cameras have higher MP resolution than the selected recorder maximum supported resolution.',
  },
  {
    name: 'Analog BNC Cameras Power Supply (SMPS)',
    slug: 'analog-bnc-smps-recommendation',
    ruleType: 'recommend_accessory',
    sourceCategorySlugs: ['cctv-cameras', 'bullet-cameras', 'dome-cameras'],
    targetCategorySlug: 'smps-power-supplies',
    sourceConditions: [{ attributeSlug: 'camera-connectivity', operator: 'in', value: ['bnc'] }],
    exclusionConditions: [{ attributeSlug: 'power-supply', operator: 'in', value: ['solar-battery', 'usb-5v'] }],
    targetConditions: [{ attributeSlug: 'cctv-accessory-type', operator: 'eq', value: 'smps' }],
    quantityMode: 'fixed',
    quantityRatio: 1,
    quantityMin: 1,
    requirement: 'essential',
    priority: 850,
    customerTitle: '12V CCTV SMPS Power Supply',
    customerMessage: 'Recommended 12V SMPS unit rated for {sourceQty} wired analog camera(s).',
  },
  {
    name: 'Analog BNC Connectors & DC Pins',
    slug: 'analog-bnc-dc-connectors',
    ruleType: 'recommend_accessory',
    sourceCategorySlugs: ['cctv-cameras', 'bullet-cameras', 'dome-cameras'],
    targetCategorySlug: 'bnc-dc-connectors',
    sourceConditions: [{ attributeSlug: 'camera-connectivity', operator: 'in', value: ['bnc'] }],
    exclusionConditions: [{ attributeSlug: 'power-supply', operator: 'in', value: ['solar-battery', 'usb-5v'] }],
    targetConditions: [],
    quantityMode: 'per_source_unit',
    quantityRatio: 2,
    quantityMin: 2,
    requirement: 'essential',
    priority: 820,
    customerTitle: 'BNC & DC Connectors',
    customerMessage: 'Recommended {qty} BNC video connectors for {sourceQty} wired camera(s) along with DC power pins.',
  },
  {
    name: 'IP Camera PoE Switch & Networking',
    slug: 'ip-camera-poe-switch',
    ruleType: 'recommend_accessory',
    sourceCategorySlugs: ['cctv-cameras', 'bullet-cameras', 'dome-cameras'],
    targetCategorySlug: 'poe-switches',
    sourceConditions: [{ attributeSlug: 'camera-connectivity', operator: 'in', value: ['ethernet-ip', 'wi-fi-lan'] }],
    exclusionConditions: [{ attributeSlug: 'power-supply', operator: 'in', value: ['solar-battery', 'usb-5v'] }],
    targetConditions: [],
    quantityMode: 'fixed',
    quantityRatio: 1,
    quantityMin: 1,
    requirement: 'essential',
    priority: 800,
    customerTitle: 'PoE Switch / NVR Power Port',
    customerMessage: 'Ensure a PoE switch or NVR with at least {sourceQty} PoE port(s), Cat6 cabling, and RJ45 connectors.',
  },
  {
    name: 'Surveillance HDD for Video Recorders',
    slug: 'recorder-surveillance-hdd',
    ruleType: 'recommend_accessory',
    sourceCategorySlugs: ['dvr-nvr-xvr', 'dvr-recorders', 'nvr-recorders', 'xvr-recorders'],
    targetCategorySlug: 'surveillance-hdd',
    sourceConditions: [],
    exclusionConditions: [],
    targetConditions: [],
    quantityMode: 'fixed',
    quantityRatio: 1,
    quantityMin: 1,
    requirement: 'optional',
    priority: 750,
    customerTitle: '24x7 Surveillance Hard Drive',
    customerMessage: 'Include a surveillance-grade SATA HDD for continuous recording retention on your {sourceQty} recorder(s).',
  },
];

async function seedQuoteCompatibilityRules({ apply = false, confirmApply = false } = {}) {
  if (apply && !confirmApply) {
    throw new Error('Pass both --apply and --confirm-apply to modify database records');
  }
  if (!apply) {
    return { mode: 'dry-run', preparedCount: DEFAULT_SMART_QUOTE_RULES.length, slugs: DEFAULT_SMART_QUOTE_RULES.map((r) => r.slug) };
  }
  let created = 0;
  for (const rule of DEFAULT_SMART_QUOTE_RULES) {
    const existing = await QuoteCompatibilityRule.exists({ slug: rule.slug });
    if (!existing) {
      await QuoteCompatibilityRule.create({ ...rule, status: CONTENT_STATUS.PUBLISHED, slugLocked: true });
      created += 1;
    }
  }
  await markRulesInitialized();
  return { mode: 'applied', total: DEFAULT_SMART_QUOTE_RULES.length, created };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const apply = args.includes('--apply');
  const confirmApply = args.includes('--confirm-apply');
  Promise.resolve()
    .then(async () => {
      if (apply) await connectDB();
      const res = await seedQuoteCompatibilityRules({ apply, confirmApply });
      console.log(JSON.stringify(res));
      if (apply) await disconnectDB();
    })
    .catch((err) => {
      console.error(err.message);
      process.exit(1);
    });
}

module.exports = { DEFAULT_SMART_QUOTE_RULES, seedQuoteCompatibilityRules };
