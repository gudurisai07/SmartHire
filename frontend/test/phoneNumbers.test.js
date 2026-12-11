import assert from 'node:assert/strict';
import test from 'node:test';
import { isPhoneNumberValid, normalizePhoneNumber, parsePhoneValue } from '../src/phoneNumbers.js';

test('validates and stores international India and UAE phone numbers', () => {
  assert.equal(isPhoneNumberValid('9876543210'), true);
  assert.equal(normalizePhoneNumber('9876543210'), '+919876543210');
  assert.equal(isPhoneNumberValid('+971501234567'), true);
  assert.equal(normalizePhoneNumber('+971501234567'), '+971501234567');
});

test('rejects invalid numbers and keeps empty phone fields optional', () => {
  assert.equal(isPhoneNumberValid('12345'), false);
  assert.equal(isPhoneNumberValid(''), true);
  assert.equal(normalizePhoneNumber(''), '');
});

test('recognizes saved international numbers when initializing the selector', () => {
  assert.deepEqual(parsePhoneValue('+971 50 123 4567'), {
    country: 'AE',
    nationalNumber: '501234567',
  });
});
