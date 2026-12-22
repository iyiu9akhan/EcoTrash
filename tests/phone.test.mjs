import assert from 'node:assert/strict';
import test from 'node:test';
import { formatBangladeshPhoneForDisplay } from '../src/lib/phone.ts';

test('renders stored Bangladeshi E.164 numbers as 01XXXXXXXXX', () => {
  assert.equal(formatBangladeshPhoneForDisplay('+8801534343434'), '01534343434');
  assert.equal(formatBangladeshPhoneForDisplay('8801711223344'), '01711223344');
  assert.equal(formatBangladeshPhoneForDisplay('+880 191 234 5678'), '01912345678');
  assert.equal(formatBangladeshPhoneForDisplay('01533333333'), '01533333333');
});

test('keeps non-Bangladeshi and empty values intact', () => {
  assert.equal(formatBangladeshPhoneForDisplay('+14155550123'), '+14155550123');
  assert.equal(formatBangladeshPhoneForDisplay(null), '');
  assert.equal(formatBangladeshPhoneForDisplay(undefined), '');
  assert.equal(formatBangladeshPhoneForDisplay('   '), '');
});
