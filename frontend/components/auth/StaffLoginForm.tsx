'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { loginSchema, parseWithContractSchema, ROLES } from '@servicedunia/contracts';
import { adminLogin } from '@/lib/api';
import { buildDeskUrl } from '@/lib/desk-url';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button } from '@/components/ui/Button';
import { FormInput } from '@/components/ui/FormField';
import { StateBanner } from '@/components/ui/StateBanner';
import { PasswordInputField } from './PasswordInputField';

/** Shared staff authentication form used by both /admin/login and /desk/login. */
export function StaffLoginForm({
  title,
  subtitle,
  redirectTo,
}: {
  title: string;
  subtitle: string;
  redirectTo: string;
}) {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    const parsed = parseWithContractSchema(loginSchema, { email: form.email.trim(), password: form.password });
    if (!parsed.ok) {
      setError(parsed.fieldErrors.email || parsed.fieldErrors.password || parsed.message);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await adminLogin(parsed.data.email, parsed.data.password);
      localStorage.setItem('adminToken', res.token);
      localStorage.setItem('adminUser', JSON.stringify(res.data));
      const target =
        res.data.role !== ROLES.SUPER_ADMIN && redirectTo.startsWith('/admin')
          ? buildDeskUrl('/job-sheets')
          : redirectTo;
      if (/^https?:\/\//i.test(target)) {
        window.location.assign(target);
      } else {
        router.push(target);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--brand-bg)] flex items-center justify-center px-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <BrandLogo size="lg" />
          </div>
          <h1 className="text-xl font-extrabold text-[var(--brand-text)]">{title}</h1>
          <p className="text-sm text-[var(--brand-muted)]">{subtitle}</p>
        </div>
        <div className="bg-white border border-[var(--brand-border)] rounded-xl p-6 sm:p-8">
          <h2 className="text-lg font-bold mb-5 text-[var(--brand-text)]">Sign In</h2>
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <FormInput
              id="staff-email"
              name="email"
              label="Email"
              type="email"
              required
              autoComplete="username"
              spellCheck={false}
              enterKeyHint="next"
              placeholder="staff@servicedunia.com"
              value={form.email}
              onChange={(e) => {
                setError('');
                setForm((prev) => ({ ...prev, email: e.target.value }));
              }}
            />
            <PasswordInputField
              id="staff-password"
              name="password"
              label="Password"
              required
              autoComplete="current-password"
              enterKeyHint="done"
              placeholder="Enter password"
              value={form.password}
              onChange={(e) => {
                setError('');
                setForm((prev) => ({ ...prev, password: e.target.value }));
              }}
            />
            {error && <StateBanner tone="error" message={error} />}
            <Button type="submit" loading={loading} className="w-full">
              Sign In
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
