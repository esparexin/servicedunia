const DeskConfig = require('../models/deskConfig.model');
const DeviceBrand = require('../models/deviceBrand.model');
const { DEVICE_TYPES } = require('../constants');
const { DEFAULT_COMMON_PROBLEM_PRESETS } = require('./deskConfigDefaults');

const VALID_DEVICE_TYPES = new Set(Object.values(DEVICE_TYPES));

function dedupeTrimmed(values = [], caseInsensitive = false) {
  const seen = new Set();
  const out = [];
  for (const raw of values) {
    const val = String(raw || '').trim();
    if (!val) continue;
    const key = caseInsensitive ? val.toLowerCase() : val;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(val);
  }
  return out;
}

async function validateSymptomKeys(rawKeys) {
  const keys = dedupeTrimmed(rawKeys, true);
  if (keys.length === 0) return [];
  const config = await DeskConfig.findOne({ key: 'default' }).select('commonProblemPresets');
  const presets = config?.commonProblemPresets?.length ? config.commonProblemPresets : DEFAULT_COMMON_PROBLEM_PRESETS;
  const validKeyMap = new Map(presets.map((p) => [p.key.toLowerCase(), p.key]));
  return keys.map((k) => {
    const canonical = validKeyMap.get(k.toLowerCase());
    if (!canonical) throw Object.assign(new Error(`Invalid symptom key in symptomKeys: ${k}`), { status: 400 });
    return canonical;
  });
}

async function normalizeServiceCompatibility(payload) {
  if (Array.isArray(payload.deviceTypes)) {
    payload.deviceTypes = [...new Set(payload.deviceTypes.filter((dt) => VALID_DEVICE_TYPES.has(dt)))];
  }
  if (Array.isArray(payload.supportedModelFamilies)) {
    payload.supportedModelFamilies = dedupeTrimmed(payload.supportedModelFamilies, true);
  }
  if (Array.isArray(payload.symptomKeys)) {
    payload.symptomKeys = await validateSymptomKeys(payload.symptomKeys);
  }
  if (Array.isArray(payload.supportedBrands)) {
    const uniqueBrandIds = dedupeTrimmed(payload.supportedBrands);
    if (uniqueBrandIds.length > 0) {
      const matched = await DeviceBrand.find({ _id: { $in: uniqueBrandIds } }).select('_id modelFamilies');
      if (matched.length !== uniqueBrandIds.length) {
        throw Object.assign(new Error('Invalid brand reference in supportedBrands'), { status: 400 });
      }
      if (Array.isArray(payload.supportedModelFamilies) && payload.supportedModelFamilies.length > 0) {
        const brandFamilies = new Set(
          matched.flatMap((b) => (b.modelFamilies || []).map((mf) => String(mf.name || '').trim().toLowerCase())),
        );
        if (
          brandFamilies.size > 0 &&
          payload.supportedModelFamilies.some((fam) => !brandFamilies.has(fam.toLowerCase()))
        ) {
          throw Object.assign(new Error('Unknown model family in supportedModelFamilies'), { status: 400 });
        }
      }
    }
    payload.supportedBrands = uniqueBrandIds;
  }
}

module.exports = {
  normalizeServiceCompatibility,
};
