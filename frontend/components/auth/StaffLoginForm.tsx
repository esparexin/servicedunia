'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { adminLogin } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { FormInput } from '@/components/ui/FormField';
import { StateBanner } from '@/components/ui/StateBanner';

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
    setLoading(true);
    setError('');
    try {
      const res = await adminLogin(form.email, form.password);
      localStorage.setItem('adminToken', res.token);
      localStorage.setItem('adminUser', JSON.stringify(res.data));
      router.push(redirectTo);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--brand-bg)] flex items-center justify-center px-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-extrabold text-[var(--brand-text)]">{title}</h1>
          <p className="text-sm text-[var(--brand-muted)] mt-1">{subtitle}</p>
        </div>
        <div className="bg-white border border-[var(--brand-border)] rounded-xl p-6 sm:p-8">
          <h2 className="text-lg font-bold mb-5 text-[var(--brand-text)]">Sign In</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormInput
              id="staff-email"
              label="Email"
              type="email"
              required
              autoComplete="email"
              placeholder="staff@servicedunia.com"
              value={form.email}
              onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
            />
            <FormInput
              id="staff-password"
              label="Password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="Enter password"
              value={form.password}
              onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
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
