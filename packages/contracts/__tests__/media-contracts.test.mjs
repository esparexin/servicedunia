import test from 'node:test';
import assert from 'node:assert/strict';
import * as esmContracts from '../dist/esm/index.js';

test('media gallery contracts enforce alt text, limits, and DTO symmetry', () => {
  assert.equal(esmContracts.API_ENDPOINTS.ADMIN.MEDIA_UPLOAD, '/admin/media/upload');
  assert.equal(esmContracts.API_ENDPOINTS.ADMIN.MEDIA_CLEANUP, '/admin/media/cleanup');
  assert.equal(esmContracts.API_ENDPOINTS.ADMIN.BLOG_UPLOAD, undefined);
  assert.equal(esmContracts.MEDIA_TARGETS.HERO, 'hero');
  assert.equal(esmContracts.MEDIA_LIMITS.MAX_HERO_IMAGES, 6);
  assert.equal(esmContracts.MEDIA_LIMITS.MAX_GALLERY_IMAGES, 10);

  const validImg = {
    public_id: 'servicedunia/services/screen',
    secure_url: 'https://res.cloudinary.com/demo/image/upload/v1/screen.webp',
    alt: 'Laptop LCD replacement at ServiceDunia Macherla',
    order: 0,
    width: 1200,
    height: 800,
  };
  assert.equal(esmContracts.galleryImageSchema.safeParse(validImg).success, true);
  assert.equal(esmContracts.galleryImageSchema.safeParse({ ...validImg, alt: '' }).success, false);
  assert.equal(esmContracts.galleryImageSchema.safeParse({ ...validImg, secure_url: 'javascript:alert(1)' }).success, false);

  assert.equal(
    esmContracts.siteSettingsDtoSchema.safeParse({
      heroGallery: [validImg],
      centerGallery: [validImg],
    }).success,
    true,
  );
  assert.equal(
    esmContracts.siteSettingsDtoSchema.safeParse({
      heroGallery: [{ ...validImg, public_id: null }],
    }).success,
    false,
  );
});
