import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const About = require('../src/models/about.model.js');
const aboutService = require('../src/services/about.service.js');

test('getPublicAbout queries strictly for PUBLISHED status so drafts are never exposed', async () => {
  const originalFindOne = About.findOne;
  let capturedQuery = null;

  About.findOne = (query) => {
    capturedQuery = query;
    return {
      lean: async () => null,
    };
  };

  try {
    const result = await aboutService.getPublicAbout();
    assert.deepEqual(capturedQuery, { status: 'PUBLISHED' });
    assert.equal(result, null);
  } finally {
    About.findOne = originalFindOne;
  }
});
