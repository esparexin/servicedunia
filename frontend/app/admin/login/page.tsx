'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { adminLogin } from '@/lib/api';

export default function AdminLoginPage() {
    const router = useRouter();
    const [form, setForm] = useState({ email: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const res = await adminLogin(form.email, form.password);
            localStorage.setItem('adminToken', res.token);
            localStorage.setItem('adminUser', JSON.stringify(res.data));
            router.push('/admin/dashboard');
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Login failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center px-4">
            <div className="w-full max-w-md">
                <div className="text-center mb-8">
                    <h1 className="text-2xl font-bold text-slate-900">ServiceDunia Admin</h1>
                    <p className="text-sm text-slate-600 mt-2">Sign in with your staff account</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-8">
                    <h2 className="text-xl font-semibold mb-6 text-slate-900">Sign In</h2>
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2" htmlFor="email">Email</label>
                            <input
                                id="email"
                                type="email"
                                required
                                placeholder="staff@servicedunia.com"
                                value={form.email}
                                onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#006BB6] focus:border-[#006BB6]"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2" htmlFor="password">Password</label>
                            <input
                                id="password"
                                type="password"
                                required
                                placeholder="********"
                                value={form.password}
                                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#006BB6] focus:border-[#006BB6]"
                            />
                        </div>
                        {error && (
                            <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-lg">{error}</div>
                        )}
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full rounded-lg bg-[#006BB6] hover:bg-[#005594] text-white py-3 font-semibold disabled:opacity-60 transition-colors"
                        >
                            {loading ? 'Signing In...' : 'Sign In'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
