import test from 'node:test';
import assert from 'node:assert/strict';
import { getWinTier, getWinCoinCount, getCellRevealDelay } from '../../lucky-club/casino-motion-core.mjs';

test('classifies positive virtual wins by payout multiplier', () => {
  assert.equal(getWinTier(15, 10, 5), 'small');
  assert.equal(getWinTier(20, 10, 10), 'win');
  assert.equal(getWinTier(50, 10, 40), 'big');
  assert.equal(getWinTier(120, 10, 110), 'mega');
});

test('does not celebrate losses, ties, or invalid amounts as wins', () => {
  assert.equal(getWinTier(100, 10, 0), 'none');
  assert.equal(getWinTier(0, 10, -10), 'none');
  assert.equal(getWinTier(Number.NaN, 10, 1), 'none');
  assert.equal(getWinTier(10, 0, 10), 'none');
});

test('uses increasingly large coin bursts for stronger wins', () => {
  assert.equal(getWinCoinCount('none'), 0);
  assert.equal(getWinCoinCount('small'), 4);
  assert.equal(getWinCoinCount('win'), 6);
  assert.equal(getWinCoinCount('big'), 9);
  assert.equal(getWinCoinCount('mega'), 12);
});

test('stops slot symbols left-to-right and row-by-row with deterministic delays', () => {
  assert.equal(getCellRevealDelay(0, 3), 0);
  assert.equal(getCellRevealDelay(1, 3), 85);
  assert.equal(getCellRevealDelay(2, 3), 170);
  assert.equal(getCellRevealDelay(3, 3), 24);
});

test('rejects invalid reveal positions and column counts', () => {
  assert.throws(() => getCellRevealDelay(-1, 3), RangeError);
  assert.throws(() => getCellRevealDelay(0, 0), RangeError);
});
