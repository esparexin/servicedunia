import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import * as esm from '../dist/esm/index.js';

const require = createRequire(import.meta.url);
const cjs = require('../dist/cjs/index.js');

test('centralized Indian mobile validation, normalization, lookup variants, and shared schema mapper', () => {
  const validTenDigit = [
    ['9876543210', '9876543210'],
    ['98765 43210', '9876543210'],
    ['987-654-3210', '9876543210'],
    ['+919876543210', '9876543210'],
    ['+91 98765 43210', '9876543210'],
    ['+91-98765-43210', '9876543210'],
    ['09876543210', '9876543210'],
    ['0 98765 43210', '9876543210'],
    ['919876543210', '9876543210'],
    ['91 98765 43210', '9876543210'],
    ['6000000000', '6000000000'],
  ];
  for (const [input, expected] of validTenDigit) {
    assert.equal(esm.normalizeIndianMobile(input), expected, `Expected valid Indian mobile for "${input}"`);
    assert.equal(cjs.normalizeIndianMobile(input), expected);
  }

  const invalidCases = [
    ['', esm.INDIAN_MOBILE_MESSAGES.REQUIRED],
    ['   ', esm.INDIAN_MOBILE_MESSAGES.REQUIRED],
    ['98765abcde', esm.INDIAN_MOBILE_MESSAGES.MALFORMED],
    ['++919876543210', esm.INDIAN_MOBILE_MESSAGES.MALFORMED],
    ['+91--9876543210', esm.INDIAN_MOBILE_MESSAGES.MALFORMED],
    ['9876543210-', esm.INDIAN_MOBILE_MESSAGES.MALFORMED],
    ['+1 9876543210', esm.INDIAN_MOBILE_MESSAGES.UNSUPPORTED_COUNTRY_CODE],
    ['+44 7911123456', esm.INDIAN_MOBILE_MESSAGES.UNSUPPORTED_COUNTRY_CODE],
    ['987654321', esm.INDIAN_MOBILE_MESSAGES.INVALID_LENGTH],
    ['98852857466666666', esm.INDIAN_MOBILE_MESSAGES.INVALID_LENGTH],
    ['00919876543210', esm.INDIAN_MOBILE_MESSAGES.INVALID_LENGTH],
    ['5876543210', esm.INDIAN_MOBILE_MESSAGES.INVALID_START],
    ['05876543210', esm.INDIAN_MOBILE_MESSAGES.INVALID_START],
    ['+91 5876543210', esm.INDIAN_MOBILE_MESSAGES.INVALID_START],
  ];
  for (const [input, expectedMessage] of invalidCases) {
    const res = esm.parseIndianMobile(input);
    assert.equal(res.ok, false, `Expected "${input}" to be rejected`);
    assert.equal(res.message, expectedMessage);
    assert.equal(esm.normalizeIndianMobile(input), null);
  }

  assert.deepEqual(esm.getIndianMobileLookupVariants('+91 98765 43210'), [
    '9876543210',
    '919876543210',
    '09876543210',
  ]);
  assert.deepEqual(esm.getIndianMobileLookupVariants('+91 7799'), ['917799', '7799']);

  const parsedCustomer = esm.parseWithContractSchema(esm.createCustomerSchema, {
    name: '  Swapna  ',
    phone: '+91 98765-43210',
    email: 'SWAPNA@EXAMPLE.COM',
    emailConfirmedWithCustomer: true,
  });
  assert.equal(parsedCustomer.ok, true);
  assert.equal(parsedCustomer.data.phone, '9876543210');
  assert.equal(parsedCustomer.data.email, 'swapna@example.com');

  const invalidCustomer = cjs.parseWithContractSchema(cjs.createCustomerSchema, {
    name: 'A',
    phone: '98852857466666666',
    email: 'bad-email',
    emailConfirmedWithCustomer: false,
  });
  assert.equal(invalidCustomer.ok, false);
  assert.equal(invalidCustomer.fieldErrors.phone, esm.INDIAN_MOBILE_MESSAGES.INVALID_LENGTH);
  assert.ok(invalidCustomer.fieldErrors.name);
  assert.ok(invalidCustomer.fieldErrors.email);
  assert.ok(invalidCustomer.fieldErrors.emailConfirmedWithCustomer);

  assert.equal(
    esm.validateContractField(
      esm.createCustomerSchema,
      { name: 'Swapna', phone: '98852857466666666', email: 'a@b.com', emailConfirmedWithCustomer: true },
      'phone',
    ),
    esm.INDIAN_MOBILE_MESSAGES.INVALID_LENGTH,
  );
  assert.equal(esm.updateCustomerSchema.safeParse({ phone: '09876543210' }).data.phone, '9876543210');
});
