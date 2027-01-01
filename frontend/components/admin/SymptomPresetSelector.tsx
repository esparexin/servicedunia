'use client';

import type { CommonProblemPresetDto } from '@servicedunia/contracts';
import { ChoiceChip } from '@/components/ui/Button';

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
        {presets.map((preset) => (
          <ChoiceChip
            key={preset.key}
            selected={activeSet.has(preset.label.toLowerCase())}
            onClick={() => toggleSymptom(preset.label)}
          >
            {preset.label}
          </ChoiceChip>
        ))}
      </div>
    </div>
  );
}