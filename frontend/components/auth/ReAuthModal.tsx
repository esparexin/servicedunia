'use client';

import { useState, type FormEvent } from 'react';
import { adminLogin } from '@/lib/api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { Button } from '@/components/ui/Button';
import { FormInput } from '@/components/ui/FormField';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { StateBanner } from '@/components/ui/StateBanner';
import { PasswordInputField } from './PasswordInputField';

/**
 * In-page staff re-authentication dialog preserving in-memory form drafts
 * when a JWT expires mid-workflow. Only unlocks drafts for the same staff account.
 */
export function ReAuthModal() {
  const { admin, sessionExpired, completeReAuth, logout } = useAdminAuth();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!sessionExpired || !admin?.email) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await adminLogin(admin.email, password);
      const restoredSame = completeReAuth(res.token, res.data);
      setPassword('');
      if (!restoredSame) {
        logout();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to verify credentials.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalDialog
      open={sessionExpired}
      onClose={() => {}}
      title="Session Expired — Sign In to Resume"
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <StateBanner
          tone="warning"
          message="Your session expired. Unsaved entries remain in memory while this tab stays open."
        />
        <p className="text-xs text-[var(--brand-muted)]">
          Sign in as <strong>{admin.email}</strong> to verify your permissions and submit your work.
        </p>
        <FormInput
          label="Staff Email"
          type="email"
          value={admin.email}
          readOnly
          className="bg-slate-100 text-slate-600"
        />
        <PasswordInputField
          label="Password"
          required
          autoComplete="current-password"
          enterKeyHint="done"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter password to unlock session"
          error={error || undefined}
        />
        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <Button variant="danger" size="sm" disabled={busy} onClick={logout}>
            Discard Drafts &amp; Logout
          </Button>
          <Button type="submit" variant="primary" size="sm" loading={busy}>
            Verify &amp; Resume
          </Button>
        </div>
      </form>
    </ModalDialog>
  );
}
