import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildCloudinaryUrl, buildResponsiveImageProps, pickPrimaryImageUrl, resolveGalleryFrameStyle, resolveGalleryImages } from '../lib/media.ts';
import { resolveAssetUrl } from '../lib/http-client.ts';

const FRONTEND_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

test('media.ts optimizes Cloudinary URLs and normalizes gallery arrays safely', () => {
  assert.equal(resolveAssetUrl('/logo.png'), '/logo.png');
  assert.ok(resolveAssetUrl('/uploads/test.jpg').endsWith('/uploads/test.jpg'));
  assert.equal(resolveAssetUrl('https://res.cloudinary.com/demo/img.webp'), 'https://res.cloudinary.com/demo/img.webp');
  const raw = 'https://res.cloudinary.com/demo/image/upload/v1700000000/servicedunia/hero/bench.jpg';
  assert.equal(
    buildCloudinaryUrl(raw, 768),
    'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_768/v1700000000/servicedunia/hero/bench.jpg',
  );

  const responsive = buildResponsiveImageProps(raw, [480, 768]);
  assert.ok(responsive.srcSet?.includes('w_480') && responsive.srcSet?.includes('w_768'));
  assert.deepEqual(buildResponsiveImageProps('/logo.webp'), { src: '/logo.webp' });

  const sorted = resolveGalleryImages({
    images: [
      { secure_url: 'https://res.cloudinary.com/demo/image/upload/b.jpg', alt: 'Second', order: 3 },
      { secure_url: 'https://res.cloudinary.com/demo/image/upload/a.jpg', alt: 'First', order: 1 },
    ],
    fallbackAlt: 'Fallback',
  });
  assert.equal(sorted[0].alt, 'First');
  assert.equal(sorted[0].order, 0);
  assert.equal(sorted[1].order, 1);

  assert.deepEqual(resolveGalleryImages({ fallbackAlt: 'None' }), []);

  // Aspect-ratio framing preserves landscape, portrait, square, and ultra-wide proportions
  assert.equal(resolveGalleryFrameStyle([{ width: 1600, height: 1000 }], 'hero').aspectRatio, '1.6');
  assert.equal(resolveGalleryFrameStyle([{ width: 900, height: 1200 }], 'feature').aspectRatio, '0.75');
  assert.equal(resolveGalleryFrameStyle([{ width: 1000, height: 1000 }], 'card').aspectRatio, '1');
  assert.equal(resolveGalleryFrameStyle([{ width: 2100, height: 900 }], 'hero').aspectRatio, '2.333');
  assert.equal(resolveGalleryFrameStyle([{ width: 900, height: 1200 }, { width: 1600, height: 900 }], 'feature').aspectRatio, '1.333');
});

test('ImageGallery and ImageLightbox follow single/multi rules, native dialog, and zero thumbnails', () => {
  const gallerySrc = fs.readFileSync(path.join(FRONTEND_ROOT, 'components/public/ImageGallery.tsx'), 'utf-8');
  const interactiveSrc = fs.readFileSync(path.join(FRONTEND_ROOT, 'components/public/ImageGalleryInteractive.tsx'), 'utf-8');
  const lightboxSrc = fs.readFileSync(path.join(FRONTEND_ROOT, 'components/public/ImageLightbox.tsx'), 'utf-8');
  const hookSrc = fs.readFileSync(path.join(FRONTEND_ROOT, 'hooks/useImageGallery.ts'), 'utf-8');

  assert.ok(!gallerySrc.includes("'use client'"), 'ImageGallery must remain a Server Component for static image markup');
  assert.ok(gallerySrc.includes('if (images.length === 0) return null'));
  assert.ok(gallerySrc.includes('aria-roledescription={multi ? \'carousel\' : undefined}'));
  assert.ok(gallerySrc.includes('fetchPriority={fetchPriority}'));
  assert.ok(gallerySrc.includes('object-contain') && gallerySrc.includes('resolveGalleryFrameStyle'));
  assert.ok(interactiveSrc.includes('dynamic(') && interactiveSrc.includes('ssr: false'), 'Lightbox must be dynamically loaded');
  assert.ok(interactiveSrc.includes('cursor-zoom-in'), 'Users must be able to tap/click images to open lightbox');
  assert.ok(!interactiveSrc.includes('Expand'), 'Inline gallery must avoid redundant Expand button overlay');
  assert.ok(!gallerySrc.includes('setInterval') && !interactiveSrc.includes('setInterval'), 'Gallery must never auto-slide');
  assert.ok(!gallerySrc.toLowerCase().includes('thumbnail') && !interactiveSrc.toLowerCase().includes('thumbnail'), 'Gallery must not render thumbnails');
  assert.ok(lightboxSrc.includes('<dialog') && !lightboxSrc.includes('role="dialog"'));
  assert.ok(lightboxSrc.includes('{open && ('), 'Lightbox must defer rendering images until opened');
  assert.ok(lightboxSrc.includes('GalleryDots') && lightboxSrc.includes('aria-live="polite"'));
  assert.ok(lightboxSrc.includes('ArrowLeft') && lightboxSrc.includes('ArrowRight'));
  assert.ok(hookSrc.includes('prefers-reduced-motion'));
  const navSrc = fs.readFileSync(path.join(FRONTEND_ROOT, 'components/public/GalleryNavButtons.tsx'), 'utf-8');
  assert.ok(navSrc.includes('touch-manipulation') && navSrc.includes('oppositeRef'));

  const heroSrc = fs.readFileSync(path.join(FRONTEND_ROOT, 'components/public/HeroBanner.tsx'), 'utf-8');
  assert.ok(heroSrc.includes('ImageGallery') && heroSrc.includes('priorityFirst'));
  assert.ok(heroSrc.includes('sd-hero-rise'), 'Hero must use lightweight reduced-motion-safe reveal animation');

  const layoutSrc = fs.readFileSync(path.join(FRONTEND_ROOT, 'app/layout.tsx'), 'utf-8');
  assert.ok(layoutSrc.includes('res.cloudinary.com') && layoutSrc.includes('preconnect'));

  for (const rel of [
    'components/admin/ServiceFormPanel.tsx',
    'components/admin/CategoryFormCard.tsx',
    'components/admin/BlogFormSidebar.tsx',
    'components/admin/AboutEditorPanel.tsx',
    'components/admin/BusinessSettingsForm.tsx',
  ]) {
    const src = fs.readFileSync(path.join(FRONTEND_ROOT, rel), 'utf-8');
    assert.ok(src.includes('GalleryManagerField'), `${rel} must reuse GalleryManagerField`);
  }

  assert.equal(pickPrimaryImageUrl([{ secure_url: '/b.png', order: 1 }, { secure_url: '/a.png', order: 0 }], '/legacy.png'), '/a.png');
  assert.equal(pickPrimaryImageUrl([], '/legacy.png'), '/legacy.png');
  assert.equal(pickPrimaryImageUrl([], undefined), undefined);

  const thumbSrc = fs.readFileSync(path.join(FRONTEND_ROOT, 'components/public/CardMediaThumb.tsx'), 'utf-8');
  assert.ok(!thumbSrc.includes("'use client'") && thumbSrc.includes('object-contain') && thumbSrc.includes('loading="lazy"'));
  for (const cardRel of [
    'components/public/CategoryCardGrid.tsx',
    'components/public/ServiceCardGrid.tsx',
    'components/public/BlogArchiveView.tsx',
  ]) {
    const src = fs.readFileSync(path.join(FRONTEND_ROOT, cardRel), 'utf-8');
    assert.ok(src.includes('CardMediaThumb'), `${cardRel} must reuse lightweight CardMediaThumb`);
    assert.ok(!src.includes('ImageGallery'), `${cardRel} must not mount full interactive carousels inside cards`);
  }
  const contactSrc = fs.readFileSync(path.join(FRONTEND_ROOT, 'components/public/ContactView.tsx'), 'utf-8');
  assert.ok(contactSrc.includes('settings.centerGallery') && contactSrc.includes('ImageGallery'));

  const managerSrc = fs.readFileSync(path.join(FRONTEND_ROOT, 'components/ui/GalleryManagerField.tsx'), 'utf-8');
  assert.ok(managerSrc.includes('AbortController') && managerSrc.includes('adminCleanupMedia'));

  const quoteFormSrc = fs.readFileSync(path.join(FRONTEND_ROOT, 'lib/quote-product-form.ts'), 'utf-8');
  assert.ok(quoteFormSrc.includes('public_id: img.public_id') && quoteFormSrc.includes('public_id: g.public_id.trim()'));
});
