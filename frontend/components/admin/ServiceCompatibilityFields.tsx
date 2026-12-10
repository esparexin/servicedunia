'use client';

import {
  DEVICE_TYPES,
  type CommonProblemPresetDto,
  type DeviceBrandDto,
  type DeviceType,
} from '@servicedunia/contracts';

const DEVICE_TYPE_OPTIONS = [
  DEVICE_TYPES.LAPTOP,
  DEVICE_TYPES.MACBOOK,
  DEVICE_TYPES.DESKTOP,
  DEVICE_TYPES.STORAGE,
  DEVICE_TYPES.MONITOR,
  DEVICE_TYPES.PRINTER,
  DEVICE_TYPES.SCANNER,
  DEVICE_TYPES.NETWORKING,
  DEVICE_TYPES.CCTV,
  DEVICE_TYPES.MOBILE_PHONE,
];

export function ServiceCompatibilityFields({
  brands,
  symptomPresets = [],
  deviceTypes,
  supportedBrands,
  supportedModelFamilies,
  symptomKeys,
  isSpecialist,
  onChangeDeviceTypes,
  onChangeSupportedBrands,
  onChangeModelFamilies,
  onChangeSymptomKeys,
  onChangeSpecialist,
}: {
  brands: DeviceBrandDto[];
  symptomPresets?: CommonProblemPresetDto[];
  deviceTypes: DeviceType[];
  supportedBrands: string[];
  supportedModelFamilies: string[];
  symptomKeys: string[];
  isSpecialist: boolean;
  onChangeDeviceTypes: (next: DeviceType[]) => void;
  onChangeSupportedBrands: (next: string[]) => void;
  onChangeModelFamilies: (next: string[]) => void;
  onChangeSymptomKeys: (next: string[]) => void;
  onChangeSpecialist: (next: boolean) => void;
}) {
  const toggleItem = <T extends string>(list: T[], val: T, setter: (next: T[]) => void) =>
    setter(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);

  const relevantBrands = brands.filter(
    (b) => deviceTypes.length === 0 || b.deviceTypes.some((dt) => deviceTypes.includes(dt)),
  );
  const selectedBrandRows = relevantBrands.filter((b) => supportedBrands.includes(b._id));
  const availableFamilies = Array.from(
    new Set(
      (selectedBrandRows.length > 0 ? selectedBrandRows : relevantBrands)
        .flatMap((b) => b.modelFamilies || [])
        .filter((mf) => deviceTypes.length === 0 || deviceTypes.includes(mf.deviceType))
        .map((mf) => mf.name),
    ),
  );
  const relevantSymptoms = symptomPresets.filter(
    (p) => deviceTypes.length === 0 || p.deviceTypes.some((dt) => deviceTypes.includes(dt)),
  );

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-slate-900">Compatibility References (SSOT)</p>
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
          <input type="checkbox" checked={isSpecialist} onChange={(e) => onChangeSpecialist(e.target.checked)} />
          <span>Specialist capability (keep Draft until verified)</span>
        </label>
      </div>

      <div className="space-y-1">
        <p className="text-xs font-bold text-slate-700">Applicable Device Types</p>
        <div className="flex flex-wrap gap-2">
          {DEVICE_TYPE_OPTIONS.map((dt) => (
            <label key={dt} className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
              <input type="checkbox" checked={deviceTypes.includes(dt)} onChange={() => toggleItem(deviceTypes, dt, onChangeDeviceTypes)} />
              <span>{dt.replace(/_/g, ' ')}</span>
            </label>
          ))}
        </div>
      </div>

      {relevantBrands.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs font-bold text-slate-700">Compatible Registry Brands</p>
          <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto">
            {relevantBrands.map((b) => (
              <label key={b._id} className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                <input type="checkbox" checked={supportedBrands.includes(b._id)} onChange={() => toggleItem(supportedBrands, b._id, onChangeSupportedBrands)} />
                <span>{b.name}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {availableFamilies.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs font-bold text-slate-700">Compatible Model Families</p>
          <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto">
            {availableFamilies.map((fam) => (
              <label key={fam} className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                <input type="checkbox" checked={supportedModelFamilies.includes(fam)} onChange={() => toggleItem(supportedModelFamilies, fam, onChangeModelFamilies)} />
                <span>{fam}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {relevantSymptoms.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs font-bold text-slate-700">Linked Desk Symptom Presets</p>
          <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto">
            {relevantSymptoms.map((sym) => (
              <label key={sym.key} className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                <input type="checkbox" checked={symptomKeys.includes(sym.key)} onChange={() => toggleItem(symptomKeys, sym.key, onChangeSymptomKeys)} />
                <span>{sym.label}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}