import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEVELOPER_NAME,
  DEVELOPER_UPI_ID,
  UPI_MAX_AMOUNT,
  buildUpiUri,
  parseUpiAmount,
} from './upi';

test('parseUpiAmount parses valid integer rupee values and rejects empty/zero', () => {
  assert.equal(parseUpiAmount('51'), 51);
  assert.equal(parseUpiAmount('₹ 250'), 250);
  assert.equal(parseUpiAmount('0'), null);
  assert.equal(parseUpiAmount(''), null);
  assert.equal(parseUpiAmount('abc'), null);
  assert.equal(parseUpiAmount('9999999'), UPI_MAX_AMOUNT);
});

test('buildUpiUri encodes payee, name, currency, and optional amount cleanly', () => {
  const uri51 = buildUpiUri(51);
  assert.ok(uri51.startsWith('upi://pay?'));
  assert.ok(uri51.includes(`pa=${encodeURIComponent(DEVELOPER_UPI_ID)}`));
  assert.ok(uri51.includes(`pn=${encodeURIComponent(DEVELOPER_NAME)}`));
  assert.ok(uri51.includes('am=51'));
  assert.ok(uri51.includes('cu=INR'));
  assert.equal(uri51.includes('+'), false);

  const uriOpen = buildUpiUri(null);
  assert.equal(uriOpen.includes('am='), false);
  assert.ok(uriOpen.includes('cu=INR'));
});
