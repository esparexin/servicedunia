import type { AdminJobSheetDto } from '@servicedunia/contracts';
import { resolveBusinessSettings } from '@servicedunia/contracts';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button } from '@/components/ui/Button';

export function JobSheetPrintView({
  jobSheet,
  onPrint,
}: {
  jobSheet: AdminJobSheetDto;
  onPrint?: () => void;
}) {
  const biz = resolveBusinessSettings();
  const est = jobSheet.currentEstimate;

  return (
    <section aria-label="Printable Job Sheet" className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1.5">
          <BrandLogo size="sm" />
          <h2 className="text-lg font-extrabold text-[var(--brand-primary)]">Job Sheet Acknowledgement</h2>
          <p className="text-xs text-slate-600">
            {biz.address.street}, {biz.address.city}, {biz.address.district}, {biz.address.state} · {biz.phoneDisplay}
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm font-black text-slate-900">{jobSheet.jobNumber}</p>
          <p className="text-xs text-slate-600">Received: {new Date(jobSheet.receivedAt).toLocaleString('en-IN')}</p>
          {jobSheet.fulfillmentMode && (
            <p className="text-xs font-semibold text-slate-700">Mode: {jobSheet.fulfillmentMode.replace(/_/g, ' ')}</p>
          )}
          {onPrint && (
            <Button variant="secondary" size="sm" className="mt-2 no-print" onClick={onPrint}>
              Print Job Sheet
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        <div className="border border-slate-100 rounded-xl p-3 bg-slate-50/50">
          <p className="text-xs font-bold uppercase text-slate-500 mb-1">Customer</p>
          <p className="font-bold text-slate-900">{jobSheet.customer.name}</p>
          <p className="text-slate-700">{jobSheet.customer.phone}</p>
          <p className="text-slate-700 text-xs">{jobSheet.customer.email}</p>
        </div>
        <div className="border border-slate-100 rounded-xl p-3 bg-slate-50/50">
          <p className="text-xs font-bold uppercase text-slate-500 mb-1">Device</p>
          <p className="font-bold text-slate-900">
            {jobSheet.device.brand} {jobSheet.device.model || ''} ({jobSheet.device.deviceType})
          </p>
          {jobSheet.device.serialOrImei && <p className="text-xs text-slate-700">Serial / IMEI: {jobSheet.device.serialOrImei}</p>}
        </div>
      </div>

      <div className="space-y-2 text-sm">
        <p><strong className="text-slate-800">Reported Problem:</strong> {jobSheet.reportedProblem}</p>
        {jobSheet.physicalCondition && <p><strong className="text-slate-800">Physical Condition:</strong> {jobSheet.physicalCondition}</p>}
        {jobSheet.receivedAccessories && <p><strong className="text-slate-800">Received Accessories:</strong> {jobSheet.receivedAccessories}</p>}
      </div>

      {est && (
        <div className="border-t border-slate-200 pt-4 space-y-2 text-sm">
          <p className="font-bold text-[var(--brand-primary)]">Estimate v{est.version} — Total: ₹{est.totalEstimatedAmount}</p>
          <p className="text-slate-700"><strong>Diagnosis:</strong> {est.diagnosis}</p>
          <p className="text-slate-700"><strong>Proposed Repair:</strong> {est.proposedRepair}</p>
        </div>
      )}

      <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-3">
        This Job Sheet confirms device receipt for inspection only. Paid repairs begin only after customer authorization.
      </p>
    </section>
  );
}
