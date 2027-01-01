'use client';

import { useState, type FormEvent } from 'react';
import { createCustomerSchema, createJobSheetSchema, DEVICE_TYPES, FULFILLMENT_MODES, type AdminJobSheetDto, type CustomerDto, type DeviceDto, type FulfillmentMode } from '@servicedunia/contracts';
import { adminCreateCustomer, adminCreateJobSheet, adminListDevices, adminSearchCustomers } from '@/lib/operations-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useDeskConfig } from '@/hooks/useDeskConfig';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { FormInput, FormSelect, FormTextarea } from '@/components/ui/FormField';
import { StateBanner } from '@/components/ui/StateBanner';
import { CustomerStepSection, type CustomerIntakeValues } from './CustomerStepSection';
import { DeviceStepSection } from './DeviceStepSection';
import { SymptomPresetSelector } from './SymptomPresetSelector';

const EMPTY_CUST: CustomerIntakeValues = { name: '', phone: '', email: '', emailConfirmedWithCustomer: false };

export function JobSheetIntakePanel({ onCreated }: { onCreated: (created: AdminJobSheetDto) => void }) {
  const { token } = useAdminAuth();
  const { bootstrap, getBrandsForDeviceType, getSymptomsForDeviceType } = useDeskConfig();

  const [customerQuery, setCustomerQuery] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerDto | null>(null);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [custForm, setCustForm] = useState<CustomerIntakeValues>(EMPTY_CUST);
  const [jobForm, setJobForm] = useState({ fulfillmentMode: 'WALK_IN' as FulfillmentMode, reportedProblem: '', physicalCondition: '', receivedAccessories: '', staffNotes: '' });
  const { busy, notice, fieldErrors, clearFieldError, clearNotice, validateField, runValidatedMutation } = useMutationFeedback();
  const debouncedQuery = useDebouncedValue(customerQuery.trim());
  const isDirty = Boolean(custForm.name || custForm.phone || custForm.email || jobForm.reportedProblem || jobForm.staffNotes);
  useUnsavedChangesGuard(isDirty);

  const enabledTypes = bootstrap?.config.enabledDeviceTypes || Object.values(DEVICE_TYPES);
  const enabledModes = bootstrap?.config.enabledFulfillmentModes || Object.values(FULFILLMENT_MODES);

  const { data: matches, error: matchesError, reload: reloadMatches } = useAsyncResource(
    (signal) => adminSearchCustomers(token || '', { q: debouncedQuery, limit: 20 }, signal).then((res) => res.data.items),
    [] as CustomerDto[],
    [token, debouncedQuery],
    Boolean(token && !selectedCustomer),
  );

  const { data: devices, error: devicesError, reload: reloadDevices } = useAsyncResource(
    (signal) => adminListDevices(token || '', selectedCustomer?._id, signal).then((res) => res.data),
    [] as DeviceDto[],
    [token, selectedCustomer?._id],
    Boolean(token && selectedCustomer?._id),
  );

  const createCustomerStep = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const res = await runValidatedMutation(createCustomerSchema, custForm, (valid) => adminCreateCustomer(token, valid), 'Customer registered.');
    if (res?.data) { setSelectedCustomer(res.data); setShowNewCustomer(false); setCustForm(EMPTY_CUST); }
  };

  const submitJobSheet = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !selectedCustomer || !selectedDeviceId) return;
    const payload = { customerId: selectedCustomer._id, deviceId: selectedDeviceId, ...jobForm };
    const res = await runValidatedMutation(createJobSheetSchema, payload, (valid) => adminCreateJobSheet(token, valid), 'Job Sheet created with secure customer access link.');
    if (res?.data) onCreated(res.data);
  };

  const selectedDeviceType = devices.find((d) => d._id === selectedDeviceId)?.deviceType;
  const symptomPresets = getSymptomsForDeviceType(selectedDeviceType);

  return (
    <SectionCard className="space-y-5">
      <h2 className="text-lg font-extrabold text-[var(--brand-primary)]">New Job Sheet Intake</h2>
      {(matchesError || devicesError) && (
        <StateBanner tone="error" message={matchesError || devicesError} onRetry={matchesError ? reloadMatches : reloadDevices} />
      )}
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      {!selectedCustomer ? (
        <CustomerStepSection
          showNewCustomer={showNewCustomer}
          customerQuery={customerQuery}
          matches={matches}
          custForm={custForm}
          fieldErrors={fieldErrors}
          busy={busy}
          onToggleNew={() => setShowNewCustomer((v) => !v)}
          onQueryChange={setCustomerQuery}
          onSelectCustomer={(c) => { setSelectedCustomer(c); setSelectedDeviceId(''); }}
          onChangeForm={setCustForm}
          onClearError={clearFieldError}
          onValidateField={(field) => validateField(createCustomerSchema, custForm, field)}
          onSubmitNew={createCustomerStep}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--brand-primary-light)] p-3 rounded-xl border border-[var(--brand-info-border)] text-sm">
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

          {selectedDeviceId ? (
            <form onSubmit={submitJobSheet} noValidate className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-200">
              <p className="col-span-full text-sm font-semibold text-slate-700">3. Job Sheet details</p>
              <FormSelect label="Service Mode" value={jobForm.fulfillmentMode} onChange={(e) => setJobForm((f) => ({ ...f, fulfillmentMode: e.target.value as FulfillmentMode }))}>
                {enabledModes.map((m) => <option key={m} value={m}>{m.replace(/_/g, ' ')}</option>)}
              </FormSelect>
              <FormInput
                label="Physical Condition" suggestions={bootstrap?.config.physicalConditionPresets} error={fieldErrors.physicalCondition} placeholder="e.g. Minor hinge scratch"
                value={jobForm.physicalCondition} onChange={(e) => setJobForm((f) => ({ ...f, physicalCondition: e.target.value }))}
              />
              <FormInput
                label="Received Accessories" suggestions={bootstrap?.config.receivedAccessoriesPresets} error={fieldErrors.receivedAccessories} placeholder="e.g. Charger, Laptop Bag"
                value={jobForm.receivedAccessories} onChange={(e) => setJobForm((f) => ({ ...f, receivedAccessories: e.target.value }))}
              />
              <div className="col-span-full">
                <SymptomPresetSelector presets={symptomPresets} reportedProblem={jobForm.reportedProblem} onSelectReportedProblem={(reportedProblem) => { clearFieldError('reportedProblem'); setJobForm((f) => ({ ...f, reportedProblem })); }} />
              </div>
              <div className="col-span-full">
                <FormTextarea
                  label="Reported Problem" required rows={2} error={fieldErrors.reportedProblem} value={jobForm.reportedProblem}
                  onChange={(e) => { clearFieldError('reportedProblem'); setJobForm((f) => ({ ...f, reportedProblem: e.target.value })); }}
                />
              </div>
              <div className="col-span-full">
                <FormTextarea label="Internal Staff Notes (Never Customer-Visible)" rows={2} error={fieldErrors.staffNotes} value={jobForm.staffNotes} onChange={(e) => setJobForm((f) => ({ ...f, staffNotes: e.target.value }))} />
              </div>
              <div className="col-span-full"><Button type="submit" variant="accent" loading={busy}>Create Job Sheet</Button></div>
            </form>
          ) : (
            <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">Select or save a device above to continue to Job Sheet details.</p>
          )}
        </div>
      )}
    </SectionCard>
  );
}
