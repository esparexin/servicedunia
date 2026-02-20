'use client';

import { useState, useEffect } from 'react';

const POPUP_STORAGE_KEY = 'sd_diagnosis_popup_last_shown';
const SHOW_DELAY_MS = 15000; // 15 seconds
const SCROLL_THRESHOLD = 0.4; // 40% scroll
const COOLDOWN_HOURS = 24;

export default function DiagnosisPopup() {
    const [isVisible, setIsVisible] = useState(false);
    const [hasClosed, setHasClosed] = useState(true); // Default to true to hide during hydration

    useEffect(() => {
        // Exclude thank-you/success pages
        const path = window.location.pathname.toLowerCase();
        if (path.includes('thank-you') || path.includes('success')) return;

        // Frequency Control
        const lastShown = localStorage.getItem(POPUP_STORAGE_KEY);
        if (lastShown) {
            const lastTime = parseInt(lastShown, 10);
            const now = Date.now();
            if (now - lastTime < COOLDOWN_HOURS * 60 * 60 * 1000) {
                return; // Still in cooldown
            }
        }

        setHasClosed(false);

        let timeoutId: NodeJS.Timeout;

        const showPopup = () => {
            setIsVisible(true);
            window.removeEventListener('scroll', handleScroll);
            clearTimeout(timeoutId);
        };

        const handleScroll = () => {
            const scrollPercent = window.scrollY / (document.documentElement.scrollHeight - window.innerHeight);
            if (scrollPercent >= SCROLL_THRESHOLD) {
                showPopup();
            }
        };

        // Trigger after delay
        timeoutId = setTimeout(showPopup, SHOW_DELAY_MS);

        // Trigger on scroll
        window.addEventListener('scroll', handleScroll, { passive: true });

        return () => {
            window.removeEventListener('scroll', handleScroll);
            clearTimeout(timeoutId);
        };
    }, []);

    const closePopup = () => {
        setIsVisible(false);
        localStorage.setItem(POPUP_STORAGE_KEY, Date.now().toString());
    };

    // Close on ESC
    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') closePopup();
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, []);

    if (hasClosed || !isVisible) return null;

    const whatsappLink = "https://wa.me/919876543210?text=Hi%20Servicedunia,%20I%20want%20to%20book%20a%20free%20diagnosis";

    return (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4">
            {/* Background Overlay */}
            <div
                className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300"
                onClick={closePopup}
            />

            {/* Popup Content */}
            <div className="relative w-full max-w-[380px] bg-white rounded-2xl sm:rounded-xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-8 sm:slide-in-from-bottom-4 duration-500 ease-out">
                {/* Close Icon */}
                <button
                    onClick={closePopup}
                    className="absolute top-3 right-3 text-slate-400 hover:text-slate-600 p-1 transition-colors"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>

                <div className="p-6 pt-8">
                    {/* Header */}
                    <div className="flex items-center gap-2 mb-2">
                        <h2 className="text-[#0F172A] text-xl font-black leading-tight">
                            Free Laptop & CCTV Diagnosis <span className="text-[#F97316]">🔧</span>
                        </h2>
                    </div>

                    <p className="text-slate-600 text-sm font-medium mb-5">
                        Get expert inspection with zero hidden charges in Palnadu & Macherla.
                    </p>

                    {/* Bullet Points */}
                    <ul className="space-y-3 mb-6">
                        {[
                            'Chip-Level Laptop Repair',
                            'CCTV Installation & Service',
                            'Fast Service in Palnadu & Macherla'
                        ].map(item => (
                            <li key={item} className="flex items-center gap-2 text-slate-700 text-[14px] font-bold">
                                <span className="flex-shrink-0 w-5 h-5 bg-orange-50 text-[#F97316] rounded-full flex items-center justify-center text-[10px]">✓</span>
                                {item}
                            </li>
                        ))}
                    </ul>

                    {/* CTA Buttons */}
                    <div className="space-y-3">
                        <a
                            href={whatsappLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-center gap-2 w-full bg-[#25D366] hover:bg-[#20bd5a] text-white py-3.5 rounded-xl font-black text-[16px] shadow-lg shadow-green-200 transition-all hover:scale-[1.02] active:scale-95"
                        >
                            <span>🟢</span> Book on WhatsApp
                        </a>

                        <button
                            onClick={closePopup}
                            className="block w-full text-center text-slate-400 hover:text-slate-600 text-[13px] font-bold py-1 transition-colors"
                        >
                            Maybe later
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
