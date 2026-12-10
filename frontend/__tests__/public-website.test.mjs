import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { NAVIGATION_CONFIG } from '@servicedunia/contracts';

const FRONTEND_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

function readFrontend(relPath) {
  return fs.readFileSync(path.join(FRONTEND_ROOT, relPath), 'utf-8');
}

test('Header navigation strictly exposes Home, Services, Blogs, About Us, and Contact Us', () => {
  const header = readFrontend('components/Header.tsx');
  assert.ok(header.includes('NAVIGATION_CONFIG.mainNav'), 'Header must consume centralized NAVIGATION_CONFIG.mainNav');
  assert.deepEqual(
    NAVIGATION_CONFIG.mainNav.map((item) => ({ label: item.label, href: item.href })),
    [
      { label: 'Home', href: '/' },
      { label: 'Services', href: '/services' },
      { label: 'Blogs', href: '/blog' },
      { label: 'About Us', href: '/about' },
      { label: 'Contact Us', href: '/contact' },
    ],
  );
  assert.ok(!header.includes('/book'), 'Header must not expose retired booking link');
});

test('Public About Us and Contact Us routes exist without customer login/booking routes', () => {
  assert.ok(fs.existsSync(path.join(FRONTEND_ROOT, 'app/about/page.tsx')));
  assert.ok(fs.existsSync(path.join(FRONTEND_ROOT, 'app/contact/page.tsx')));
  assert.ok(!fs.existsSync(path.join(FRONTEND_ROOT, 'app/book/page.tsx')));
  assert.ok(!fs.existsSync(path.join(FRONTEND_ROOT, 'app/login/page.tsx')));
  assert.ok(!fs.existsSync(path.join(FRONTEND_ROOT, 'app/register/page.tsx')));

  const nextConfig = readFrontend('next.config.ts');
  assert.ok(nextConfig.includes("source: '/book'"));
  assert.ok(nextConfig.includes("destination: '/contact'"));
});
