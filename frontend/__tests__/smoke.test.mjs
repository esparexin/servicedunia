import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const FRONTEND_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

test('frontend core route shells and API client exist', () => {
  const requiredFiles = [
    'app/layout.tsx',
    'app/page.tsx',
    'app/services/page.tsx',
    'app/contact/page.tsx',
    'app/book/page.tsx',
    'app/blog/page.tsx',
    'app/admin/layout.tsx',
    'components/WhatsAppButton.tsx',
    'components/DiagnosisPopup.tsx',
    'lib/api.ts',
  ];

  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(FRONTEND_ROOT, rel)), `Missing expected frontend file: ${rel}`);
  }
});

test('frontend package configuration declares lint, type-check, test, and build scripts', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(FRONTEND_ROOT, 'package.json'), 'utf-8'));
  assert.equal(typeof pkg.scripts.lint, 'string');
  assert.equal(typeof pkg.scripts['type-check'], 'string');
  assert.equal(typeof pkg.scripts.test, 'string');
  assert.equal(typeof pkg.scripts.build, 'string');
});
