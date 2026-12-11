'use client';

import { useId, useState, type FormEvent } from 'react';
import { DEVICE_TYPES, FULFILLMENT_MODES, type AdminJobSheetDto, type CustomerDto, type DeviceDto, type FulfillmentMode } from '@servicedunia/contracts';
import { adminCreateCustomer, adminCreateJobSheet, adminListDevices, adminSearchCustomers } from '@/lib/operations-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useDeskConfig } from '@/hooks/useDeskConfig';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { FormInput, FormSelect, FormTextarea } from '@/components/ui/FormField';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { DeviceStepSection } from './DeviceStepSection';
import { SymptomPresetSelector } from './SymptomPresetSelector';

export function JobSheetIntakePanel({ onCreated }: { onCreated: (created: AdminJobSheetDto) => void }) {
  const { token } = useAdminAuth();
  const { bootstrap, getBrandsForDeviceType, getSymptomsForDeviceType } = useDeskConfig();
  const condListId = useId();
  const accListId = useId();

  const [customerQuery, setCustomerQuery] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerDto | null>(null);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [custForm, setCustForm] = useState({ name: '', phone: '', email: '', emailConfirmedWithCustomer: false });
  const [jobForm, setJobForm] = useState({
    fulfillmentMode: 'WALK_IN' as FulfillmentMode,
    reportedProblem: '',
    physicalCondition: '',
    receivedAccessories: '',
    staffNotes: '',
  });
  const { busy, notice, clearNotice, runMutation } = useMutationFeedback();
  const debouncedQuery = useDebouncedValue(customerQuery.trim(), 250);

  const enabledTypes = bootstrap?.config.enabledDeviceTypes || Object.values(DEVICE_TYPES);
  const enabledModes = bootstrap?.config.enabledFulfillmentModes || Object.values(FULFILLMENT_MODES);

  const { data: matches } = useAsyncResource(
    () => adminSearchCustomers(token || '', { q: debouncedQuery, limit: 20 }).then((res) => res.data.items),
    [] as CustomerDto[],
    [token, debouncedQuery],
    Boolean(token && !selectedCustomer),
  );

  const { data: devices, reload: reloadDevices } = useAsyncResource(
    () => adminListDevices(token || '', selectedCustomer?._id).then((res) => res.data),
    [] as DeviceDto[],
    [token, selectedCustomer?._id],
    Boolean(token && selectedCustomer?._id),
  );

  const createCustomerStep = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const res = await runMutation(() => adminCreateCustomer(token, custForm), 'Customer registered.');
    if (res?.data) { setSelectedCustomer(res.data); setShowNewCustomer(false); }
  };

  const submitJobSheet = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !selectedCustomer || !selectedDeviceId) return;
    const res = await runMutation(
      () => adminCreateJobSheet(token, { customerId: selectedCustomer._id, deviceId: selectedDeviceId, ...jobForm }),
      'Job Sheet created with secure customer access link.',
    );
    if (res?.data) onCreated(res.data);
  };

  const selectedDeviceType = devices.find((d) => d._id === selectedDeviceId)?.deviceType;
  const symptomPresets = getSymptomsForDeviceType(selectedDeviceType);

  return (
    <SectionCard className="space-y-5">
      <h2 className="text-lg font-extrabold text-blue-900">New Job Sheet Intake</h2>
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      {!selectedCustomer ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-slate-700">1. Search existing customer before registering a new one</p>
            <Button size="sm" variant="secondary" onClick={() => setShowNewCustomer((v) => !v)}>{showNewCustomer ? 'Back to Search' : '+ New Customer'}</Button>
          </div>
          {!showNewCustomer ? (
            <>
              <SearchFilterBar query={customerQuery} onQueryChange={setCustomerQuery} placeholder="Search by customer name, phone, or email..." searchLabel="Search customer for Job Sheet" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto">
                {matches.map((c) => (
                  <button key={c._id} type="button" onClick={() => { setSelectedCustomer(c); setSelectedDeviceId(''); }} className="text-left p-3 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50 transition-colors">
                    <p className="font-bold text-blue-900 text-sm">{c.name}</p>
                    <p className="text-xs text-slate-600">{c.phone} · {c.email}</p>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <form onSubmit={createCustomerStep} className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <FormInput label="Customer Name" required value={custForm.name} onChange={(e) => setCustForm((f) => ({ ...f, name: e.target.value }))} />
              <FormInput label="Mobile Number" required value={custForm.phone} onChange={(e) => setCustForm((f) => ({ ...f, phone: e.target.value }))} />
              <FormInput label="Email Address" type="email" required value={custForm.email} onChange={(e) => setCustForm((f) => ({ ...f, email: e.target.value }))} />
              <label className="col-span-full flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                <input type="checkbox" required checked={custForm.emailConfirmedWithCustomer} onChange={(e) => setCustForm((f) => ({ ...f, emailConfirmedWithCustomer: e.target.checked }))} />
                <span>Confirmed email address directly with the customer</span>
              </label>
              <Button type="submit" size="sm" loading={busy}>Register &amp; Select Customer</Button>
            </form>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-blue-50 p-3 rounded-xl border border-blue-100 text-sm">
            <span><strong>Customer:</strong> {selectedCustomer.name} ({selectedCustomer.phone} · {selectedCustomer.email})</span>
            <Button size="sm" variant="ghost" onClick={() => { setSelectedCustomer(null); setSelectedDeviceId(''); }}>Change</Button>
          </div>

          <DeviceStepSection
            token={token || ''}
            customerId={selectedCustomer._id}
            devices={devices}
            selectedDeviceId={selectedDeviceId}
            onSelectDevice={setSelectedDeviceId}
            onDeviceCreated={(id) => { setSelectedDeviceId(id); reloadDevices(); }}
            enabledDeviceTypes={enabledTypes}
            getBrandsForDeviceType={getBrandsForDeviceType}
          />

          <form onSubmit={submitJobSheet} className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <FormSelect label="Service Mode" value={jobForm.fulfillmentMode} onChange={(e) => setJobForm((f) => ({ ...f, fulfillmentMode: e.target.value as FulfillmentMode }))}>
              {enabledModes.map((m) => <option key={m} value={m}>{m.replace(/_/g, ' ')}</option>)}
            </FormSelect>
            <FormInput label="Physical Condition" list={condListId} placeholder="e.g. Minor hinge scratch" value={jobForm.physicalCondition} onChange={(e) => setJobForm((f) => ({ ...f, physicalCondition: e.target.value }))} />
            <FormInput label="Received Accessories" list={accListId} placeholder="e.g. Charger, Laptop Bag" value={jobForm.receivedAccessories} onChange={(e) => setJobForm((f) => ({ ...f, receivedAccessories: e.target.value }))} />
            <datalist id={condListId}>{(bootstrap?.config.physicalConditionPresets || []).map((p) => <option key={p} value={p} />)}</datalist>
            <datalist id={accListId}>{(bootstrap?.config.receivedAccessoriesPresets || []).map((p) => <option key={p} value={p} />)}</datalist>
            <div className="col-span-full">
              <SymptomPresetSelector presets={symptomPresets} reportedProblem={jobForm.reportedProblem} onSelectReportedProblem={(reportedProblem) => setJobForm((f) => ({ ...f, reportedProblem }))} />
            </div>
            <div className="col-span-full"><FormTextarea label="Reported Problem" required rows={2} value={jobForm.reportedProblem} onChange={(e) => setJobForm((f) => ({ ...f, reportedProblem: e.target.value }))} /></div>
            <div className="col-span-full"><FormTextarea label="Internal Staff Notes (Never Customer-Visible)" rows={2} value={jobForm.staffNotes} onChange={(e) => setJobForm((f) => ({ ...f, staffNotes: e.target.value }))} /></div>
            <div className="col-span-full"><Button type="submit" variant="accent" loading={busy} disabled={!selectedDeviceId}>Create Job Sheet</Button></div>
          </form>
        </div>
      )}
    </SectionCard>
  );
}
