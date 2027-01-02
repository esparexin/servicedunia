'use client';

import { useCallback, useEffect, useState } from 'react';
import type { GuestProfileDto, GuestProfileUpdate, GuestQuotationDetail } from '@servicedunia/contracts';
import { fetchGuestQuotations, updateGuestProfile, updateGuestQuotationEmail } from '@/lib/quote-api';

export function useGuestQuotations() {
  const [profile, setProfile] = useState<GuestProfileDto | null>(null);
  const [quotations, setQuotations] = useState<GuestQuotationDetail[]>([]);
  const [settledNonce, setSettledNonce] = useState(-1);
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchGuestQuotations(controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setProfile(res.profile);
        setQuotations(res.quotations || []);
        setError(null);
        setSettledNonce(reloadNonce);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Could not load quotation history.');
        setSettledNonce(reloadNonce);
      });
    return () => controller.abort();
  }, [reloadNonce]);

  const saveProfile = useCallback(async (input: GuestProfileUpdate) => {
    const updated = await updateGuestProfile(input);
    setProfile(updated);
    return updated;
  }, []);

  const saveQuotationEmail = useCallback(async (id: string, email: string | null) => {
    const updated = await updateGuestQuotationEmail(id, email);
    setQuotations((prev) => prev.map((q) => (q.id === id ? updated : q)));
    return updated;
  }, []);

  return {
    profile,
    quotations,
    loading: settledNonce !== reloadNonce,
    error,
    reload: () => setReloadNonce((n) => n + 1),
    saveProfile,
    saveQuotationEmail,
  };
}
