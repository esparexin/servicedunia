'use client';

import {
  ACCESS_LEVEL_LABELS,
  ALL_PERMISSIONS,
  APP_DISPLAY_NAMES,
  getPermissionMetadata,
  type AppId,
  type PermissionAccessLevel,
} from '@servicedunia/contracts';
import { SectionCard } from '@/components/ui/Card';
import { StatusBadge, type BadgeTone } from '@/components/ui/StatusBadge';

const LEVEL_TONES: Record<PermissionAccessLevel, BadgeTone> = {
  read: 'neutral',
  draft_write: 'warning',
  write: 'info',
  restricted: 'danger',
};

const APP_PERMISSION_PREFIX: Partial<Record<AppId, string>> = {
  servicedunia: 'cms.',
  desk: 'desk.',
  quote: 'quote.',
};

interface RoleCardProps {
  role: string;
  app: AppId;
  label: string;
  description: string;
  permissions: readonly string[];
  showCodes: boolean;
}

/** Human-readable role capability card grouped by business area with restricted-action clarity. */
export function RolePermissionCard({ role, app, label, description, permissions, showCodes }: RoleCardProps) {
  const grantedSet = new Set(permissions);
  const grouped = new Map<string, Array<{ perm: string; label: string; accessLevel: PermissionAccessLevel; description: string }>>();

  for (const perm of permissions) {
    const meta = getPermissionMetadata(perm);
    const list = grouped.get(meta.group) || [];
    list.push({ perm, label: meta.label, accessLevel: meta.accessLevel, description: meta.description });
    grouped.set(meta.group, list);
  }

  const appPrefix = APP_PERMISSION_PREFIX[app] || '';
  const restrictedInApp = ALL_PERMISSIONS
    .filter((p) => p.startsWith(appPrefix) && !grantedSet.has(p))
    .map((p) => ({ perm: p, label: getPermissionMetadata(p).label }));

  return (
    <SectionCard className="space-y-3 flex flex-col">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-[var(--brand-text)]">{label}</h3>
          <p className="text-xs text-[var(--brand-muted)] mt-0.5">{description}</p>
          {showCodes && <p className="text-[11px] font-mono text-[var(--brand-muted)] mt-0.5">{role}</p>}
        </div>
        <StatusBadge tone="accent" className="shrink-0">{APP_DISPLAY_NAMES[app] || app}</StatusBadge>
      </div>

      <div className="pt-2 border-t border-[var(--brand-border-subtle)] space-y-2.5">
        {Array.from(grouped.entries()).map(([groupName, entries]) => (
          <div key={groupName} className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--brand-muted)]">{groupName}</p>
            <ul className="space-y-1">
              {entries.map((item) => (
                <li key={item.perm} title={item.description} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[var(--brand-text)] font-medium">
                    {item.label}
                    {showCodes && <span className="ml-1.5 text-[11px] font-mono text-[var(--brand-muted)]">({item.perm})</span>}
                  </span>
                  <StatusBadge tone={LEVEL_TONES[item.accessLevel]}>{ACCESS_LEVEL_LABELS[item.accessLevel]}</StatusBadge>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {restrictedInApp.length > 0 && (
        <details className="mt-auto pt-2 border-t border-[var(--brand-border-subtle)] text-xs">
          <summary className="cursor-pointer font-semibold text-[var(--brand-muted)] select-none">
            Restricted in this role ({restrictedInApp.length})
          </summary>
          <ul className="mt-1.5 space-y-1 text-[var(--brand-muted)]">
            {restrictedInApp.map((item) => (
              <li key={item.perm}>
                • {item.label}{showCodes ? ` (${item.perm})` : ''}
              </li>
            ))}
          </ul>
        </details>
      )}
    </SectionCard>
  );
}
