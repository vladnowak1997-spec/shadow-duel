import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldShowZeroBalanceChoices, ZERO_BALANCE_CHOICES } from '../../lucky-club/zero-balance-core.js';

test('shows the joke prompt when balance is zero and no blackjack hand is active', () => {
  assert.equal(shouldShowZeroBalanceChoices({ balance: 0, activeBlackjack: null }), true);
});

test('does not interrupt an active blackjack hand even if stake consumed the balance', () => {
  assert.equal(shouldShowZeroBalanceChoices({ balance: 0, activeBlackjack: { status: 'playing' } }), false);
});

test('does not show the prompt with positive, missing, or invalid balance', () => {
  assert.equal(shouldShowZeroBalanceChoices({ balance: 15 }), false);
  assert.equal(shouldShowZeroBalanceChoices({}), false);
  assert.equal(shouldShowZeroBalanceChoices(null), false);
});

test('contains the four requested labels exactly', () => {
  assert.deepEqual(ZERO_BALANCE_CHOICES, [
    'Заложить квартиру.', 'Уйти на СВО.', 'Взять в долг.', 'Взять в рот.'
  ]);
});