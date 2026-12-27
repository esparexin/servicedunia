import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { runCodeHygiene } from '../check-code-hygiene.mjs';
import { scanSecrets } from '../scan-secrets.mjs';

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function writeFiles(root, fileMap) {
  for (const [rel, content] of Object.entries(fileMap)) {
    const full = path.join(root, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content);
  }
}

test('code-hygiene: detects duplicate DB, duplicate contracts, hardcoded business values, destructive seed, and unused deps', () => {
  const dir = makeTempDir('sd-hygiene-');
  try {
    writeFiles(dir, {
      'backend/package.json': JSON.stringify({ dependencies: { unusedpkg: '^1.0.0' } }),
      'backend/src/config/db.js': 'mongoose.connect(uri);\n',
      'backend/src/services/bad.service.js': [
        "const { z } = require('zod');",
        "const ROLES = { ADMIN: 'ADMIN' };",
        "mongoose.connect('mongodb://localhost/test');",
        "const phone = '9876543210';",
        "const site = 'https://servicedunia.com';",
      ].join('\n'),
      'backend/src/scripts/seedLaunchCatalogue.js': 'await Service.deleteMany({});\n',
      'frontend/components/BadCard.tsx': [
        "const url = 'https://wa.me/12345';",
        "const canonical = 'https://www.servicedunia.com/bad';",
        "const res = fetch('/api/admin/users');",
        "if (confirm('Delete?')) {}",
        "const txt = 'lorem ipsum dolor';",
      ].join('\n'),
      'packages/contracts/src/canonical-url.ts': "export const CANONICAL_SITE_URL = 'https://www.servicedunia.com';\n",
      'packages/contracts/src/bad.ts': "export const LEAK = 'https://servicedunia.com';\n",
    });

    const { violations } = runCodeHygiene(dir);
    assert.ok(violations.some((v) => v.includes('[duplicate-db]')));
    assert.ok(violations.some((v) => v.includes('[duplicate-contract]')));
    assert.ok(violations.some((v) => v.includes('[hardcoded-business]')));
    assert.ok(violations.some((v) => v.includes('[hardcoded-site-url]') && v.includes('bad.service.js')));
    assert.ok(violations.some((v) => v.includes('[hardcoded-site-url]') && v.includes('BadCard.tsx')));
    assert.ok(violations.some((v) => v.includes('[hardcoded-site-url]') && v.includes('packages/contracts/src/bad.ts')));
    assert.ok(!violations.some((v) => v.includes('packages/contracts/src/canonical-url.ts:')));
    assert.ok(violations.some((v) => v.includes('[destructive-seed]')));
    assert.ok(violations.some((v) => v.includes('[unused-dependency]')));
    assert.ok(violations.some((v) => v.includes('[duplicate-endpoint]')));
    assert.ok(violations.some((v) => v.includes('[duplicate-api-client]')));
    assert.ok(violations.some((v) => v.includes('[ui-antipattern]')));
    assert.ok(violations.some((v) => v.includes('[dummy-data]')));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('scan-secrets: ignores gitignored local .env but catches tracked credentials without leaking secret values', () => {
  const dir = makeTempDir('sd-secrets-');
  const syntheticMongoUri = ['mongodb+srv://', 'appuser:', 'secretpass@cluster.example.net/db'].join('');
  const syntheticApiKey = ['AI', 'za', '0'.repeat(35)].join('');

  try {
    execFileSync('git', ['init'], { cwd: dir, stdio: 'ignore' });
    writeFiles(dir, {
      '.gitignore': '.env\n.env.*\n!.env.example\n',
      'backend/.env': `MONGODB_URI=${syntheticMongoUri}\n`,
      'backend/.env.example': `MONGODB_URI=${['mongodb+srv://', '<user>:', '<pass>@cluster.example.net/servicedunia'].join('')}\n`,
      'backend/src/app.js': 'export const ok = true;\n',
    });
    execFileSync('git', ['add', '.gitignore', 'backend/.env.example', 'backend/src/app.js'], { cwd: dir, stdio: 'ignore' });

    const clean = scanSecrets(dir);
    assert.deepEqual(clean.violations, []);

    writeFiles(dir, {
      'backend/src/leaked.js': `const key = '${syntheticApiKey}';\n`,
    });
    const leaked = scanSecrets(dir);
    assert.equal(leaked.violations.length, 1);
    assert.equal(leaked.violations[0].file, 'backend/src/leaked.js');
    assert.equal(leaked.violations[0].secretType, 'Google API Key');
    assert.ok(!JSON.stringify(leaked).includes(syntheticApiKey));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
