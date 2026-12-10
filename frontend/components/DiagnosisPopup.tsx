'use client';

import { useEffect, useState } from 'react';
import { ANALYTICS_EVENTS, resolveBusinessSettings } from '@servicedunia/contracts';
import type { SiteSettings } from '@/lib/api';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { TrackedActionLink } from '@/components/analytics/TrackedActionLink';

const POPUP_STORAGE_KEY = 'sd_diagnosis_popup_last_shown';
const SHOW_DELAY_MS = 15000;
const SCROLL_THRESHOLD = 0.4;
const COOLDOWN_MS = 24 * 60 * 60 * 1000;

/** Timed and scroll-triggered Free Diagnosis WhatsApp modal using native top-layer `<dialog>`. */
export default function DiagnosisPopup({ settings }: { settings?: SiteSettings }) {
  const [isVisible, setIsVisible] = useState(false);
  const biz = resolveBusinessSettings(settings);

  useEffect(() => {
    const path = window.location.pathname.toLowerCase();
    if (path.includes('thank-you') || path.includes('success') || path.startsWith('/admin')) {
      return;
    }

    const lastShown = localStorage.getItem(POPUP_STORAGE_KEY);
    if (lastShown && Date.now() - parseInt(lastShown, 10) < COOLDOWN_MS) {
      return;
    }

    let timeoutId = 0;

    const showPopup = () => {
      setIsVisible(true);
      window.removeEventListener('scroll', handleScroll);
      window.clearTimeout(timeoutId);
    };

    const handleScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable > 0 && window.scrollY / scrollable >= SCROLL_THRESHOLD) {
        showPopup();
      }
    };

    timeoutId = window.setTimeout(showPopup, SHOW_DELAY_MS);
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.clearTimeout(timeoutId);
    };
  }, []);

  const closePopup = () => {
    setIsVisible(false);
    localStorage.setItem(POPUP_STORAGE_KEY, Date.now().toString());
  };

  return (
    <ModalDialog
      open={isVisible}
      onClose={closePopup}
      title="Free Device Diagnosis"
      maxWidthClass="max-w-[380px]"
    >
      <p className="text-slate-600 text-sm font-medium mb-4">
        Get a transparent inspection quote with no hidden charges in {biz.address.city} &amp; {biz.address.district}.
      </p>

      <ul className="space-y-2.5 mb-6">
        {[
          'Chip-Level Laptop & Desktop Repair',
          'Data Recovery & IT Support',
          `Serving ${biz.address.city} & ${biz.address.district}`,
        ].map((item) => (
          <li key={item} className="flex items-center gap-2 text-slate-800 text-sm font-semibold">
            <span aria-hidden="true" className="flex-shrink-0 w-5 h-5 bg-orange-50 text-orange-700 rounded-full flex items-center justify-center text-xs">
              ✓
            </span>
            {item}
          </li>
        ))}
      </ul>

      <div className="space-y-3">
        <TrackedActionLink
          eventName={ANALYTICS_EVENTS.WHATSAPP_DIAGNOSIS_CLICK}
          placement="diagnosis_popup"
          targetType="whatsapp"
          href={biz.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full bg-[#128C7E] hover:bg-[#0F766E] text-white py-3.5 rounded-xl font-bold text-base shadow-sm transition-colors"
        >
          WhatsApp Free Diagnosis
        </TrackedActionLink>
        <button
          type="button"
          onClick={closePopup}
          className="block w-full text-center text-slate-600 hover:text-slate-900 text-sm font-semibold py-2 rounded-lg transition-colors"
        >
          Maybe later
        </button>
      </div>
    </ModalDialog>
  );
}
