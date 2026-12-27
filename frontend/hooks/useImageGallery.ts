'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** Manage native scroll-snap gallery state, polite announcements, and full-screen lightbox navigation. */
export function useImageGallery(count: number) {
  const trackRef = useRef<HTMLDivElement>(null);
  const lightboxTrackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [announcement, setAnnouncement] = useState('');
  const userInteractedRef = useRef(false);
  const pendingTargetRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);

  const clampIndex = useCallback((idx: number) => Math.max(0, Math.min(count - 1, idx)), [count]);

  const scrollTrackTo = useCallback(
    (el: HTMLDivElement | null, idx: number, instant = false) => {
      if (!el || count <= 1) return;
      const target = clampIndex(idx);
      const left = target * el.clientWidth;
      el.scrollTo({ left, behavior: instant || prefersReducedMotion() ? 'auto' : 'smooth' });
    },
    [clampIndex, count],
  );

  const goToSlide = useCallback(
    (idx: number) => {
      userInteractedRef.current = true;
      const next = clampIndex(idx);
      pendingTargetRef.current = next;
      setActiveIndex(next);
      scrollTrackTo(trackRef.current, next);
      if (count > 1) setAnnouncement(`Image ${next + 1} of ${count}`);
      if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = window.setTimeout(() => { pendingTargetRef.current = null; }, 450);
    },
    [clampIndex, count, scrollTrackTo],
  );

  const syncFromTrack = useCallback(
    (el: HTMLDivElement | null, setter: (idx: number) => void, announceOnSettle: boolean) => {
      if (!el || el.clientWidth <= 0) return;
      const next = clampIndex(Math.round(el.scrollLeft / el.clientWidth));
      setter(next);
      if (announceOnSettle && userInteractedRef.current && count > 1) {
        setAnnouncement(`Image ${next + 1} of ${count}`);
      }
    },
    [clampIndex, count],
  );

  const handleTrackScroll = useCallback(() => {
    userInteractedRef.current = true;
    if (pendingTargetRef.current === null) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => syncFromTrack(trackRef.current, setActiveIndex, false));
    }
    if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
    settleTimerRef.current = window.setTimeout(() => {
      pendingTargetRef.current = null;
      syncFromTrack(trackRef.current, setActiveIndex, true);
    }, 120);
  }, [syncFromTrack]);

  const openLightbox = useCallback(
    (idx: number) => {
      const target = clampIndex(idx);
      setLightboxIndex(target);
      setLightboxOpen(true);
      requestAnimationFrame(() => scrollTrackTo(lightboxTrackRef.current, target, true));
    },
    [clampIndex, scrollTrackTo],
  );

  const closeLightbox = useCallback(() => setLightboxOpen(false), []);

  const goToLightboxSlide = useCallback(
    (idx: number) => {
      const next = clampIndex(idx);
      setLightboxIndex(next);
      scrollTrackTo(lightboxTrackRef.current, next);
    },
    [clampIndex, scrollTrackTo],
  );

  const handleLightboxScroll = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => syncFromTrack(lightboxTrackRef.current, setLightboxIndex, false));
  }, [syncFromTrack]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
    };
  }, []);

  return {
    trackRef,
    lightboxTrackRef,
    activeIndex,
    lightboxOpen,
    lightboxIndex,
    announcement,
    goToSlide,
    handleTrackScroll,
    openLightbox,
    closeLightbox,
    goToLightboxSlide,
    handleLightboxScroll,
  };
}
