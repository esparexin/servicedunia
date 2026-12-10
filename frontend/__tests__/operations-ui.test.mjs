import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const FRONTEND_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

function readFrontend(relPath) {
  return fs.readFileSync(path.join(FRONTEND_ROOT, relPath), 'utf-8');
}

test('AdminShell exposes Job Sheets and Customers inside existing Admin navigation', () => {
  const shell = readFrontend('components/admin/AdminShell.tsx');
  assert.ok(shell.includes("href: '/admin/job-sheets'"));
  assert.ok(shell.includes("href: '/admin/customers'"));
});

test('JobSheetIntakePanel requires customer search-first selection and email confirmation', () => {
  const intake = readFrontend('components/admin/JobSheetIntakePanel.tsx');
  assert.ok(intake.includes('adminSearchCustomers'));
  assert.ok(intake.includes('emailConfirmedWithCustomer'));

  const printView = readFrontend('components/documents/JobSheetPrintView.tsx');
  assert.ok(!printView.includes('internalNotes'));
  assert.ok(!printView.includes('staffNotes'));
});
