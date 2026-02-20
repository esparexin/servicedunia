'use client';
import { useState } from 'react';
import { submitRequest } from '@/lib/api';

export default function BookPage() {
    const [form, setForm] = useState({ customerName: '', phone: '', message: '', serviceId: '' });
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [msg, setMsg] = useState('');

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
        setForm(f => ({ ...f, [e.target.name]: e.target.value }));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setStatus('loading');
        try {
            const res = await submitRequest(form);
            setMsg(res.message);
            setStatus('success');
            setForm({ customerName: '', phone: '', message: '', serviceId: '' });
        } catch (err: unknown) {
            setMsg(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
            setStatus('error');
        }
    };

    return (
        <div className="max-w-lg mx-auto px-4 sm:px-6 section-pad">
            {/* Compact header */}
            <div className="text-center mb-6">
                <h1 className="font-extrabold mb-1 text-blue-900">
                    Book a <span className="text-gradient">Service</span>
                </h1>
                <p className="text-gray-500 text-sm">Fill your details — we'll call you shortly.</p>
            </div>

            {/* Trust badges row — compact, above the form */}
            <div className="flex justify-center gap-4 mb-5 flex-wrap">
                {[
                    { icon: '🔬', label: 'Free Diagnosis' },
                    { icon: '⚡', label: 'Same-Day' },
                    { icon: '🛡️', label: '30-Day Warranty' },
                ].map(c => (
                    <div key={c.label} className="flex items-center gap-1.5 text-xs font-semibold text-blue-800 bg-blue-50 border border-blue-100 px-3 py-1.5 rounded-full">
                        <span>{c.icon}</span>{c.label}
                    </div>
                ))}
            </div>

            <div className="bg-white border border-blue-100 shadow-sm rounded-2xl p-5 sm:p-7">
                {status === 'success' ? (
                    <div className="text-center py-8">
                        <div className="text-5xl mb-3">✅</div>
                        <h2 className="text-xl font-bold text-green-600 mb-2">Booking Received!</h2>
                        <p className="text-gray-600 font-medium text-sm">{msg}</p>
                        <button onClick={() => setStatus('idle')} className="mt-5 text-orange-600 hover:text-orange-700 font-bold underline text-sm">
                            Book Another Service
                        </button>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-bold text-gray-800 mb-1.5" htmlFor="customerName">
                                Your Name *
                            </label>
                            <input
                                id="customerName"
                                name="customerName"
                                type="text"
                                required
                                placeholder="e.g. Ravi Kumar"
                                value={form.customerName}
                                onChange={handleChange}
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-600 focus:bg-white focus:ring-1 focus:ring-blue-600 transition-all text-sm"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-800 mb-1.5" htmlFor="phone">
                                Mobile Number *
                            </label>
                            <input
                                id="phone"
                                name="phone"
                                type="tel"
                                required
                                placeholder="10-digit mobile number"
                                pattern="[0-9]{10}"
                                value={form.phone}
                                onChange={handleChange}
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-600 focus:bg-white focus:ring-1 focus:ring-blue-600 transition-all text-sm"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-800 mb-1.5" htmlFor="message">
                                Describe Your Issue
                            </label>
                            <textarea
                                id="message"
                                name="message"
                                rows={3}
                                placeholder="e.g. My laptop screen is cracked, keyboard not working..."
                                value={form.message}
                                onChange={handleChange}
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-600 focus:bg-white focus:ring-1 focus:ring-blue-600 transition-all resize-none text-sm"
                            />
                        </div>

                        {status === 'error' && (
                            <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 rounded-xl font-medium">
                                ❌ {msg}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={status === 'loading'}
                            className="w-full gradient-accent text-white py-3.5 rounded-xl font-bold text-base hover:shadow-md transition-all disabled:opacity-60"
                        >
                            {status === 'loading' ? '⏳ Submitting...' : '🚀 Submit Booking Request'}
                        </button>

                        <p className="text-center text-gray-500 text-xs font-medium">
                            Or call us at{' '}
                            <a href="tel:+919876543210" className="text-orange-600 hover:text-orange-700 font-bold underline">
                                +91 98765 43210
                            </a>
                        </p>
                    </form>
                )}
            </div>
        </div>
    );
}
