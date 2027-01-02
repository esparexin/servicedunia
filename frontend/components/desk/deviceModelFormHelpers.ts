import {
  CONTENT_STATUS,
  DEVICE_TYPES,
  HARDWARE_ARCHITECTURES,
  UPGRADE_COMPATIBILITY,
  type ContentStatus,
  type CreateDeviceModelInput,
  type DeviceModelDto,
  type DeviceType,
  type HardwareArchitecture,
  type UpgradeCompatibility,
  type UpdateDeviceBrandInput,
  type VerificationSourceDto,
} from '@servicedunia/contracts';

export interface ModelFormValues {
  brand: string;
  modelFamily: string;
  modelName: string;
  deviceType: DeviceType;
  generation: string;
  releaseYear: string;
  architecture: HardwareArchitecture;
  identifiersText: string;
  hardwareSummary: string;
  ramCompatibility: UpgradeCompatibility;
  storageCompatibility: UpgradeCompatibility;
  compatibilityNote: string;
  symptomKeysText: string;
  serviceSlugsText: string;
  lastVerifiedAt: string;
  verificationSourcesText: string;
  status: ContentStatus;
}

export const EMPTY_MODEL_FORM: ModelFormValues = {
  brand: '',
  modelFamily: '',
  modelName: '',
  deviceType: DEVICE_TYPES.LAPTOP,
  generation: '',
  releaseYear: '',
  architecture: HARDWARE_ARCHITECTURES.UNKNOWN,
  identifiersText: '',
  hardwareSummary: '',
  ramCompatibility: UPGRADE_COMPATIBILITY.VERIFY_AT_INTAKE,
  storageCompatibility: UPGRADE_COMPATIBILITY.VERIFY_AT_INTAKE,
  compatibilityNote: '',
  symptomKeysText: '',
  serviceSlugsText: '',
  lastVerifiedAt: '',
  verificationSourcesText: '',
  status: CONTENT_STATUS.DRAFT,
};

export function formatVerificationSources(list?: VerificationSourceDto[]): string {
  return (list || []).map((s) => `${s.label} | ${s.url}`).join('\n');
}

export function parseVerificationSources(raw: string): VerificationSourceDto[] {
  return raw
    .split('\n')
    .map((line) => line.split('|').map((p) => p.trim()))
    .filter(([label, url]) => Boolean(label && url && /^https?:\/\//i.test(url)))
    .slice(0, 6)
    .map(([label, url]) => ({ label, url }));
}

export function parseCsvTokens(raw: string, max: number): string[] {
  return Array.from(new Set(raw.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean))).slice(0, max);
}

export function toModelFormValues(m: DeviceModelDto): ModelFormValues {
  return {
    brand: typeof m.brand === 'string' ? m.brand : m.brand._id,
    modelFamily: m.modelFamily,
    modelName: m.modelName,
    deviceType: m.deviceType,
    generation: m.generation || '',
    releaseYear: m.releaseYear ? String(m.releaseYear) : '',
    architecture: m.architecture,
    identifiersText: (m.modelIdentifiers || []).join(', '),
    hardwareSummary: m.hardwareSummary || '',
    ramCompatibility: m.ramCompatibility,
    storageCompatibility: m.storageCompatibility,
    compatibilityNote: m.compatibilityNote || '',
    symptomKeysText: (m.commonSymptomKeys || []).join(', '),
    serviceSlugsText: (m.relatedServiceSlugs || []).join(', '),
    lastVerifiedAt: m.lastVerifiedAt ? m.lastVerifiedAt.slice(0, 10) : '',
    verificationSourcesText: formatVerificationSources(m.verificationSources),
    status: m.status,
  };
}

export function buildModelSubmitPayload(form: ModelFormValues, isSuperAdmin: boolean, isEdit: boolean): CreateDeviceModelInput {
  const yr = Number(form.releaseYear);
  return {
    brand: form.brand,
    modelFamily: form.modelFamily.trim(),
    modelName: form.modelName.trim(),
    deviceType: form.deviceType,
    generation: form.generation.trim(),
    ...(Number.isInteger(yr) && yr >= 1995 ? { releaseYear: yr } : {}),
    architecture: form.architecture,
    modelIdentifiers: Array.from(new Set(form.identifiersText.split(',').map((s) => s.trim()).filter(Boolean))).slice(0, 20),
    hardwareSummary: form.hardwareSummary.trim(),
    ramCompatibility: form.ramCompatibility,
    storageCompatibility: form.storageCompatibility,
    compatibilityNote: form.compatibilityNote.trim(),
    commonSymptomKeys: parseCsvTokens(form.symptomKeysText, 12),
    relatedServiceSlugs: parseCsvTokens(form.serviceSlugsText, 10),
    verificationSources: parseVerificationSources(form.verificationSourcesText),
    ...(form.lastVerifiedAt ? { lastVerifiedAt: new Date(form.lastVerifiedAt).toISOString() } : {}),
    status: isSuperAdmin && isEdit ? form.status : CONTENT_STATUS.DRAFT,
  };
}

export function buildBrandDetailsPatch(
  existingFamilies: Array<{ name: string; deviceType: DeviceType }> | undefined,
  deviceType: DeviceType,
  familiesText: string,
  modelGuidance: string,
  issuesText: string,
): UpdateDeviceBrandInput {
  const kept = (existingFamilies || []).filter((mf) => mf.deviceType !== deviceType);
  const added = familiesText.split(',').map((s) => s.trim()).filter(Boolean).map((name) => ({ name, deviceType }));
  const commonIssues = issuesText.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 8);
  const hasProfile = Boolean(modelGuidance.trim() || commonIssues.length > 0);
  return {
    modelFamilies: [...kept, ...added],
    ...(hasProfile ? { repairProfile: { modelGuidance: modelGuidance.trim(), commonIssues } } : {}),
  };
}
