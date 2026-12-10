'use client';

import type { CommonProblemPresetDto } from '@servicedunia/contracts';

export function SymptomPresetSelector({
  presets,
  reportedProblem,
  onSelectReportedProblem,
}: {
  presets: CommonProblemPresetDto[];
  reportedProblem: string;
  onSelectReportedProblem: (nextValue: string) => void;
}) {
  if (presets.length === 0) return null;

  const activeSet = new Set(
    reportedProblem.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean),
  );

  const toggleSymptom = (label: string) => {
    const parts = reportedProblem.split(',').map((s) => s.trim()).filter(Boolean);
    const exists = parts.some((p) => p.toLowerCase() === label.toLowerCase());
    const next = exists
      ? parts.filter((p) => p.toLowerCase() !== label.toLowerCase())
      : [...parts, label];
    onSelectReportedProblem(next.join(', '));
  };

  return (
    <div className="space-y-1.5">
      <p className="text-xs font-semibold text-slate-700">
        Common Customer Symptoms{' '}
        <span className="font-normal text-slate-500">(optional preset — does not set diagnosis or estimate)</span>
      </p>
      <div className="flex flex-wrap gap-1.5">
        {presets.map((preset) => {
          const selected = activeSet.has(preset.label.toLowerCase());
          return (
            <button
              key={preset.key}
              type="button"
              onClick={() => toggleSymptom(preset.label)}
              aria-pressed={selected}
              className={`px-2.5 py-1.5 text-xs rounded-lg border transition-colors ${
                selected
                  ? 'bg-blue-50 border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}