import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldShowZeroBalanceChoices, ZERO_BALANCE_CHOICES } from '../../lucky-club/zero-balance-core.js';

test('shows the joke prompt when balance cannot cover the selected bet', () => {
  assert.equal(shouldShowZeroBalanceChoices({ balance: 0, selectedBet: 10 }), true);
  assert.equal(shouldShowZeroBalanceChoices({ balance: 5, selectedBet: 10 }), true);
});

test('does not interrupt an active blackjack hand even if balance is below the next bet', () => {
  assert.equal(shouldShowZeroBalanceChoices({ balance: 0, selectedBet: 10, activeBlackjack: { status: 'playing' } }), false);
});

test('does not show the prompt when the selected bet is affordable', () => {
  assert.equal(shouldShowZeroBalanceChoices({ balance: 10, selectedBet: 10 }), false);
  assert.equal(shouldShowZeroBalanceChoices({ balance: 15, selectedBet: 10 }), false);
});

test('does not show the prompt with invalid state', () => {
  assert.equal(shouldShowZeroBalanceChoices({}), false);
  assert.equal(shouldShowZeroBalanceChoices(null), false);
});

test('contains the four requested labels exactly', () => {
  assert.deepEqual(ZERO_BALANCE_CHOICES, [
    'Заложить квартиру.', 'Уйти на СВО.', 'Взять в долг.', 'Взять в рот.'
  ]);
});