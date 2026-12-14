import test from 'node:test';
import assert from 'node:assert/strict';
import '../../lucky-club/balance-actions-core.js';

const { resetVirtualBalance } = globalThis.LuckyClubBalanceActions;

test('zeroes the virtual balance while preserving the rest of the game state', () => {
  const current = {
    balance: 320,
    machineId: 'roulette',
    stats: { spins: 8, wins: 3, totalBet: 250, totalPayout: 180 },
    history: [{ net: -70 }]
  };
  const next = resetVirtualBalance(current);
  assert.equal(next.balance, 0);
  assert.equal(next.machineId, 'roulette');
  assert.deepEqual(next.stats, current.stats);
  assert.deepEqual(next.history, current.history);
  assert.equal(current.balance, 320);
});

test('rejects an invalid game state', () => {
  assert.throws(() => resetVirtualBalance(null), TypeError);
  assert.throws(() => resetVirtualBalance([]), TypeError);
});