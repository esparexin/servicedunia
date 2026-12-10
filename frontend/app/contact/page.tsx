'use client';
import { useState } from 'react';
import { submitRequest } from '@/lib/api';

export default function ContactPage() {
    const [form, setForm] = useState({ customerName: '', phone: '', message: '', serviceId: '' });
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [msg, setMsg] = useState('');

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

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

    const contactItems = [
        { icon: '??', title: 'Location', lines: ['Macherla, Palnadu District', 'Andhra Pradesh - 522426'] },
        { icon: '??', title: 'Phone / WhatsApp', lines: ['+91 98765 43210'], link: 'tel:+919876543210' },
        { icon: '??', title: 'Email', lines: ['support@servicedunia.com'], link: 'mailto:support@servicedunia.com' },
        { icon: '??', title: 'Working Hours', lines: ['Mon - Sat: 9 AM - 7 PM', 'Sunday: Closed'] },
    ];

    return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 section-pad lg:text-[17px]">
            <div className="text-center mb-6 sm:mb-8">
                <h1 className="font-extrabold mb-1.5 text-blue-900">
                    Contact <span className="text-gradient">Us</span>
                </h1>
                <p className="text-gray-600 text-base lg:text-lg font-medium">Reach out via call, WhatsApp, or send a message below.</p>
            </div>

            <div className="flex gap-3 mb-6">
                <a
                    href="https://wa.me/919876543210?text=Hi%2C%20I%20need%20help%20with%20my%20device"
                    target="_blank"
                    rel="noopener"
                    className="flex-1 gradient-accent text-white py-3.5 rounded-xl font-bold text-center transition-all shadow-sm text-base hover:shadow-md"
                >
                    WhatsApp Us
                </a>
                <a
                    href="tel:+919876543210"
                    className="flex-1 gradient-accent text-white py-3.5 rounded-xl font-bold text-center hover:shadow-md transition-all text-base"
                >
                    Call Now
                </a>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-8">
                <div className="bg-white border border-blue-100 shadow-sm rounded-2xl p-5 sm:p-6 flex flex-col order-1 lg:order-2">
                    <h3 className="text-lg font-bold mb-4 text-blue-900">Send us a Message</h3>
                    {status === 'success' ? (
                        <div className="text-center py-8 flex-1 flex flex-col justify-center">
                            <div className="text-4xl mb-3">?</div>
                            <h2 className="text-lg font-bold text-green-600 mb-1">Message Sent!</h2>
                            <p className="text-gray-600 font-medium text-base">{msg}</p>
                            <button onClick={() => setStatus('idle')} className="mt-4 text-orange-600 hover:text-orange-700 font-bold underline text-base">
                                Send another message
                            </button>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-3.5 flex-1 flex flex-col">
                            <div>
                                <label className="block text-[15px] lg:text-base font-bold text-gray-800 mb-1" htmlFor="customerName">Your Name *</label>
                                <input
                                    id="customerName"
                                    name="customerName"
                                    type="text"
                                    required
                                    placeholder="e.g. Ravi Kumar"
                                    value={form.customerName}
                                    onChange={handleChange}
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-colors text-base"
                                />
                            </div>
                            <div>
                                <label className="block text-[15px] lg:text-base font-bold text-gray-800 mb-1" htmlFor="phone">Mobile Number *</label>
                                <input
                                    id="phone"
                                    name="phone"
                                    type="tel"
                                    required
                                    placeholder="10-digit mobile number"
                                    pattern="[0-9]{10}"
                                    value={form.phone}
                                    onChange={handleChange}
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-colors text-base"
                                />
                            </div>
                            <div className="flex-1">
                                <label className="block text-[15px] lg:text-base font-bold text-gray-800 mb-1" htmlFor="message">Message *</label>
                                <textarea
                                    id="message"
                                    name="message"
                                    required
                                    rows={3}
                                    placeholder="How can we help you?"
                                    value={form.message}
                                    onChange={handleChange}
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-colors resize-none text-base min-h-[90px]"
                                />
                            </div>
                            {status === 'error' && (
                                <div className="bg-red-50 border border-red-200 text-red-600 text-base px-3 py-2 rounded-lg font-medium">{msg}</div>
                            )}
                            <button
                                type="submit"
                                disabled={status === 'loading'}
                                className="w-full gradient-accent text-white py-3.5 rounded-xl font-bold text-base hover:shadow-md transition-all disabled:opacity-60 mt-auto"
                            >
                                {status === 'loading' ? 'Sending...' : 'Send Message'}
                            </button>
                        </form>
                    )}
                </div>

                <div className="space-y-3 order-2 lg:order-1">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                        {contactItems.map((c) => (
                            <div key={c.title} className="bg-white border border-blue-100 shadow-sm rounded-2xl p-4 flex gap-3">
                                <span className="text-2xl flex-shrink-0">{c.icon}</span>
                                <div>
                                    <h3 className="font-bold text-blue-900 text-base lg:text-lg mb-0.5">{c.title}</h3>
                                    {c.lines.map((line) =>
                                        c.link ? (
                                            <a key={line} href={c.link} className="block text-orange-600 hover:text-orange-700 font-medium transition-colors text-base">
                                                {line}
                                            </a>
                                        ) : (
                                            <p key={line} className="text-gray-600 text-sm lg:text-base font-medium">{line}</p>
                                        )
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
