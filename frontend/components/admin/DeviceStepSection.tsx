'use client';

import { useState, type FormEvent } from 'react';
import {
  createDeviceSchema,
  DEVICE_TYPES,
  type DeviceBrandDto,
  type DeviceDto,
  type DeviceType,
} from '@servicedunia/contracts';
import { adminCreateDevice } from '@/lib/operations-api';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { Button, ChoiceChip } from '@/components/ui/Button';
import { FormInput, FormSelect } from '@/components/ui/FormField';
import { StateBanner } from '@/components/ui/StateBanner';

export function DeviceStepSection({
  token,
  customerId,
  devices,
  selectedDeviceId,
  onSelectDevice,
  onDeviceCreated,
  enabledDeviceTypes,
  getBrandsForDeviceType,
}: {
  token: string;
  customerId: string;
  devices: DeviceDto[];
  selectedDeviceId: string;
  onSelectDevice: (id: string) => void;
  onDeviceCreated: (id: string) => void;
  enabledDeviceTypes: DeviceType[];
  getBrandsForDeviceType: (dt: DeviceType) => DeviceBrandDto[];
}) {
  const [showNew, setShowNew] = useState(false);
  const [customBrand, setCustomBrand] = useState('');
  const [devForm, setDevForm] = useState<{
    deviceType: DeviceType;
    brand: string;
    model: string;
    serialOrImei: string;
  }>({ deviceType: enabledDeviceTypes[0] || DEVICE_TYPES.LAPTOP, brand: '', model: '', serialOrImei: '' });
  const { busy, notice, fieldErrors, clearFieldError, clearNotice, runValidatedMutation } = useMutationFeedback();

  const matchingBrands = getBrandsForDeviceType(devForm.deviceType);
  const selectedBrand = matchingBrands.find((b) => b.name === devForm.brand);
  const familySuggestions = (selectedBrand?.modelFamilies || []).filter(
    (mf) => mf.deviceType === devForm.deviceType,
  );
  const isCustom = devForm.brand === '__custom__';

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    const resolvedBrand = isCustom ? customBrand.trim() : devForm.brand;
    const res = await runValidatedMutation(
      createDeviceSchema,
      { customerId, ...devForm, brand: resolvedBrand },
      (valid) => adminCreateDevice(token, valid),
      'Device registered.',
    );
    if (res?.data) {
      setShowNew(false);
      setCustomBrand('');
      onDeviceCreated(res.data._id);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-slate-700">2. Select customer device or register a new device</p>
        <Button size="sm" variant="secondary" onClick={() => setShowNew((v) => !v)}>{showNew ? 'Cancel' : '+ Add Device'}</Button>
      </div>
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}
      {showNew ? (
        <form onSubmit={handleCreate} noValidate className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
          <FormSelect
            label="Type"
            value={devForm.deviceType}
            onChange={(e) => setDevForm((f) => ({ ...f, deviceType: e.target.value as DeviceType, brand: '' }))}
          >
            {enabledDeviceTypes.map((t) => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
          </FormSelect>
          <FormSelect label="Brand" required error={!isCustom ? fieldErrors.brand : undefined} value={devForm.brand} onChange={(e) => { clearFieldError('brand'); setDevForm((f) => ({ ...f, brand: e.target.value })); }}>
            <option value="">Choose brand...</option>
            {matchingBrands.map((b) => <option key={b._id} value={b.name}>{b.name}</option>)}
            <option value="__custom__">Other (Enter manually)</option>
          </FormSelect>
          {isCustom && (
            <FormInput label="Custom Brand Name" required error={fieldErrors.brand} value={customBrand} onChange={(e) => { clearFieldError('brand'); setCustomBrand(e.target.value); }} />
          )}
          <FormInput
            label="Model"
            suggestions={familySuggestions.map((mf) => mf.name)}
            placeholder="e.g. Inspiron 15 3520"
            error={fieldErrors.model}
            value={devForm.model}
            onChange={(e) => { clearFieldError('model'); setDevForm((f) => ({ ...f, model: e.target.value })); }}
          />
          <FormInput
            label="Serial / IMEI"
            placeholder="Optional"
            error={fieldErrors.serialOrImei}
            value={devForm.serialOrImei}
            onChange={(e) => { clearFieldError('serialOrImei'); setDevForm((f) => ({ ...f, serialOrImei: e.target.value })); }}
          />
          {familySuggestions.length > 0 && (
            <div className="col-span-full flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-medium text-slate-600 mr-1">Model family:</span>
              {familySuggestions.map((mf) => (
                <ChoiceChip
                  key={mf.name}
                  selected={devForm.model.trim().toLowerCase() === mf.name.toLowerCase()}
                  onClick={() => setDevForm((f) => ({ ...f, model: mf.name }))}
                >
                  {mf.name}
                </ChoiceChip>
              ))}
            </div>
          )}
          <div className="col-span-full"><Button type="submit" size="sm" loading={busy}>Save Device</Button></div>
        </form>
      ) : (
        <FormSelect label="Select Device" required value={selectedDeviceId} onChange={(e) => onSelectDevice(e.target.value)}>
          <option value="">Choose device...</option>
          {devices.map((d) => (
            <option key={d._id} value={d._id}>
              {d.brand} {d.model || ''} ({d.deviceType}){d.serialOrImei ? ` - ${d.serialOrImei}` : ''}
            </option>
          ))}
        </FormSelect>
      )}
    </div>
  );
}
