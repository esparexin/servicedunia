import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import * as esmContracts from '../dist/esm/index.js';

const require = createRequire(import.meta.url);
const cjsContracts = require('../dist/cjs/index.js');

test('evaluateQuoteCctvCompatibility validates channel headroom, tech/res match, power, and accessories', () => {
  assert.equal(typeof cjsContracts.evaluateQuoteCctvCompatibility, 'function');

  const bncSystem = esmContracts.evaluateQuoteCctvCompatibility([
    {
      name: '8Ch DVR',
      quantity: 1,
      categorySlugs: ['dvr-recorders'],
      specifications: { 'recorder-type': 'dvr', channels: '8-ch', 'max-resolution-supported': '5mp', 'sata-hdd-bays': 1 },
    },
    {
      name: '2MP Bullet Camera',
      quantity: 5,
      categorySlugs: ['bullet-cameras'],
      specifications: { 'camera-shape': 'bullet', 'camera-connectivity': ['bnc'], 'recorder-compatibility': 'dvr-xvr', resolution: '2mp' },
    },
  ]);
  assert.equal(bncSystem.hasCctvItems, true);
  assert.equal(bncSystem.metrics.remainingChannels, 3);
  assert.ok(bncSystem.checks.some((c) => c.id === 'channel-capacity' && c.level === 'ok'));
  assert.ok(bncSystem.checks.some((c) => c.id === 'smps-required'));
  assert.ok(bncSystem.checks.some((c) => c.id === 'bnc-cabling' && c.detail.includes('10 BNC connectors')));
  assert.ok(bncSystem.checks.some((c) => c.id === 'surveillance-hdd'));

  const mismatch = esmContracts.evaluateQuoteCctvCompatibility([
    {
      name: '4Ch NVR',
      quantity: 1,
      categorySlugs: ['nvr-recorders'],
      specifications: { 'recorder-type': 'nvr', channels: '4-ch', 'max-resolution-supported': '4mp', 'poe-ports': 4 },
    },
    {
      name: '5MP IP Camera',
      quantity: 6,
      categorySlugs: ['dome-cameras'],
      specifications: { 'camera-shape': 'dome', 'camera-connectivity': ['ethernet-ip'], 'recorder-compatibility': 'nvr-ip', resolution: '5mp' },
    },
  ]);
  assert.equal(mismatch.metrics.remainingChannels, -2);
  assert.ok(mismatch.checks.some((c) => c.id === 'channel-capacity' && c.level === 'warning'));
  assert.ok(mismatch.checks.some((c) => c.id === 'resolution-limit' && c.level === 'warning'));
  assert.ok(mismatch.checks.some((c) => c.id === 'poe-capacity' && c.level === 'warning'));

  const techMismatch = cjsContracts.evaluateQuoteCctvCompatibility([
    {
      name: '4Ch NVR',
      quantity: 1,
      categorySlugs: ['nvr-recorders'],
      specifications: { 'recorder-type': 'nvr', channels: '4-ch' },
    },
    {
      name: '2MP Analog Camera',
      quantity: 2,
      categorySlugs: ['dome-cameras'],
      specifications: { 'camera-shape': 'dome', 'camera-connectivity': ['bnc'] },
    },
  ]);
  assert.ok(techMismatch.checks.some((c) => c.id === 'tech-bnc-nvr' && c.level === 'warning'));

  // Restored power-supply specs: solar/battery standalone cameras don't trigger SMPS/PoE warnings
  const solarOnly = esmContracts.evaluateQuoteCctvCompatibility([
    {
      name: '4G Solar Camera',
      quantity: 2,
      categorySlugs: ['solar-cameras'],
      specifications: {
        'camera-shape': 'bullet',
        'camera-connectivity': ['4g-sim'],
        'power-supply': 'solar-battery',
      },
    },
  ]);
  assert.ok(!solarOnly.checks.some((c) => c.id === 'smps-required'));
  assert.ok(!solarOnly.checks.some((c) => c.id === 'poe-capacity'));

  // Restored power-supply & spec labels for power-supply, lens-size, camera-movement, bnc-signal-format
  assert.equal(esmContracts.DEPRECATED_CAMERA_SPEC_KEYS.size, 0);
  assert.equal(esmContracts.formatSpecificationLabel('power-supply'), 'Power Source');
  assert.equal(esmContracts.formatSpecificationLabel('lens-size'), 'Lens Size');
  assert.equal(esmContracts.formatSpecificationLabel('camera-movement'), 'Camera Movement');
  assert.equal(esmContracts.formatSpecificationLabel('bnc-signal-format'), 'BNC Signal Format');
  assert.equal(esmContracts.formatSpecificationValue('lens-size', '3-6mm'), '3.6mm');
  assert.equal(esmContracts.formatSpecificationValue('power-supply', 'poe'), 'PoE (802.3af/at)');
});
