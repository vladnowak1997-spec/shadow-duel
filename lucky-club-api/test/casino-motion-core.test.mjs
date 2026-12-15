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

import test from 'node:test';
import assert from 'node:assert/strict';
import { getWinningPaths } from '../../lucky-club/casino-motion-core.mjs';

test('returns the exact winning cells for each neon payline', () => {
  const grid = Array.from({ length: 3 }, () => Array(5).fill('coin'));
  const paths = getWinningPaths('neon', {
    wins: [
      { cells: [[0, 0], [1, 1], [2, 2], [1, 3], [0, 4]] },
      { cells: [[1, 0], [1, 1], [1, 2], [1, 3], [1, 4]] }
    ]
  }, grid);
  assert.deepEqual(paths, [
    [[0, 0], [1, 1], [2, 2], [1, 3], [0, 4]],
    [[1, 0], [1, 1], [1, 2], [1, 3], [1, 4]]
  ]);
});

test('builds line paths for sevens and wheel line wins', () => {
  const sevensGrid = Array.from({ length: 3 }, () => Array(3).fill('seven'));
  assert.deepEqual(getWinningPaths('sevens', { linePayout: 10 }, sevensGrid), [
    [[1, 0], [1, 1], [1, 2]]
  ]);

  const wheelGrid = Array.from({ length: 3 }, () => Array(3).fill('coin'));
  assert.deepEqual(getWinningPaths('wheel', { lineWins: [{ row: 0 }, { row: 2 }] }, wheelGrid), [
    [[0, 0], [0, 1], [0, 2]],
    [[2, 0], [2, 1], [2, 2]]
  ]);
});

test('ignores malformed, duplicate-only and out-of-grid winning paths', () => {
  const grid = Array.from({ length: 2 }, () => Array(3).fill('coin'));
  assert.deepEqual(getWinningPaths('neon', {
    wins: [
      { cells: [[0, 0], [1, 1]] },
      { cells: [[0, 0], [0, 0]] },
      { cells: [[0, 0], [5, 5]] },
      { cells: 'invalid' }
    ]
  }, grid), [[[0, 0], [1, 1]]]);
});
