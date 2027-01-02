'use client';

import {
  APP_ROLE_DEFINITIONS,
  APPS,
  ROLES,
  type AppRole,
  type AppRoleAssignment,
  type BusinessAppId,
  type Role,
} from '@servicedunia/contracts';
import { FormSelect } from '@/components/ui/FormField';
import { StateBanner } from '@/components/ui/StateBanner';

const APP_SECTIONS: ReadonlyArray<{ app: BusinessAppId; label: string }> = [
  { app: APPS.SERVICEDUNIA, label: 'ServiceDunia (Website & CMS)' },
  { app: APPS.DESK, label: 'ServiceDunia Desk (Service & Repair)' },
  { app: APPS.QUOTE, label: 'Smart Quote (Catalogue & Quotations)' },
];

const ALL_ROLE_DEFS = Object.values(APP_ROLE_DEFINITIONS);

/** Multi-application role assignment selector backing AdminUser.appRoles. */
export function UserAppRolesField({
  accountRole,
  value,
  disabled = false,
  onChange,
}: {
  accountRole: Role;
  value: AppRoleAssignment[];
  disabled?: boolean;
  onChange: (next: AppRoleAssignment[]) => void;
}) {
  if (accountRole === ROLES.SUPER_ADMIN) {
    return (
      <div className="col-span-full">
        <StateBanner
          tone="info"
          message="Super Admin inherits full access across ServiceDunia, ServiceDunia Desk, Smart Quote, and Administration."
        />
      </div>
    );
  }

  const updateAppRole = (app: BusinessAppId, roleValue: string) => {
    const filtered = value.filter((item) => item.app !== app);
    if (!roleValue) {
      onChange(filtered);
      return;
    }
    onChange([...filtered, { app, role: roleValue as AppRole }]);
  };

  return (
    <div className="col-span-full space-y-2 border-t border-[var(--brand-border-subtle)] pt-3">
      <div>
        <p className="text-xs font-bold text-[var(--brand-text)]">Application Roles (Deny-by-Default)</p>
        <p className="text-xs text-[var(--brand-muted)]">
          Assign explicit roles per application. Leaving all unassigned blocks access until assigned.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {APP_SECTIONS.map(({ app, label }) => {
          const current = value.find((item) => item.app === app)?.role || '';
          const options = ALL_ROLE_DEFS.filter((def) => def.app === app);
          return (
            <FormSelect
              key={app}
              label={label}
              disabled={disabled}
              value={current}
              onChange={(e) => updateAppRole(app, e.target.value)}
            >
              <option value="">No access</option>
              {options.map((def) => (
                <option key={def.role} value={def.role}>
                  {def.label}
                </option>
              ))}
            </FormSelect>
          );
        })}
      </div>
    </div>
  );
}
