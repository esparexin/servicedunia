'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { adminLogin } from '@/lib/api';
import Image from 'next/image';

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
        <div className="min-h-screen bg-blue-50/50 flex items-center justify-center px-4">
            <div className="w-full max-w-md">
                <div className="text-center mb-8 flex flex-col items-center">
                    <Image src="/logo.png" alt="ServiceDunia Logo" width={200} height={56} className="h-12 w-auto" priority />
                    <p className="text-gray-600 mt-2 font-medium">Admin Dashboard Login</p>
                </div>
                <div className="bg-white border border-blue-100 shadow-md rounded-2xl p-8">
                    <h2 className="text-2xl font-bold mb-6 text-blue-900">Sign In</h2>
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label className="block text-sm font-bold text-gray-800 mb-2" htmlFor="email">Email</label>
                            <input
                                id="email"
                                type="email"
                                required
                                placeholder="admin@servicedunia.com"
                                value={form.email}
                                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                                className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-shadow"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-gray-800 mb-2" htmlFor="password">Password</label>
                            <input
                                id="password"
                                type="password"
                                required
                                placeholder="••••••••"
                                value={form.password}
                                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                                className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-shadow"
                            />
                        </div>
                        {error && (
                            <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 rounded-xl font-medium">❌ {error}</div>
                        )}
                        <button type="submit" disabled={loading} className="w-full gradient-accent text-white py-4 rounded-xl font-bold text-[16px] hover:shadow-md transition-all disabled:opacity-60">
                            {loading ? '⏳ Signing In...' : 'Sign In →'}
                        </button>
                    </form>
                </div>
                <p className="text-center text-gray-600 text-sm mt-4">
                    Default: admin@servicedunia.com / Admin@1234
                </p>
            </div>
        </div>
    );
}
