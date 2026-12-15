import test from 'node:test';
import assert from 'node:assert/strict';
import '../../lucky-club/bet-controls-core.js';

const { isValidStoredStake, parseStakeInput, formatStakeInput } = globalThis.LuckyClubBetControls;

test('accepts whole and fractional stakes up to two decimal places', () => {
  assert.equal(parseStakeInput('25', 100), 25);
  assert.equal(parseStakeInput('12.34', 100), 12.34);
  assert.equal(parseStakeInput('12,5', 100), 12.5);
  assert.equal(parseStakeInput(' 0,01 ', 100), 0.01);
});

test('rejects empty, zero, negative, malformed and over-precision stakes', () => {
  for (const value of ['', '0', '-1', '1.234', 'abc', '1e2', '1,']) {
    assert.throws(() => parseStakeInput(value, 100));
  }
});

test('does not allow a manual stake above the current virtual balance', () => {
  assert.throws(() => parseStakeInput('100.01', 100), /баланс/i);
  assert.throws(() => parseStakeInput('1', 0), /баланс/i);
});

test('validates persisted stakes independently from the current balance', () => {
  assert.equal(isValidStoredStake(0.01), true);
  assert.equal(isValidStoredStake(1234.56), true);
  assert.equal(isValidStoredStake(0), false);
  assert.equal(isValidStoredStake(-1), false);
  assert.equal(isValidStoredStake(1.234), false);
  assert.equal(isValidStoredStake(10000001), false);
  assert.equal(isValidStoredStake(Number.NaN), false);
});

test('formats current stake for the editable field without unnecessary zeroes', () => {
  assert.equal(formatStakeInput(20), '20');
  assert.equal(formatStakeInput(12.5), '12.5');
  assert.equal(formatStakeInput(0.01), '0.01');
});
