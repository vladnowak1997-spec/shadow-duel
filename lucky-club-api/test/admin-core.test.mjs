import test from 'node:test';
import assert from 'node:assert/strict';
import { safeCompareSecret, summarizeUser, normalizePagination } from '../admin-core.mjs';

const key = 'A'.repeat(48);

test('accepts the configured admin secret and rejects wrong or short values', () => {
  assert.equal(safeCompareSecret(key, key), true);
  assert.equal(safeCompareSecret('B'.repeat(48), key), false);
  assert.equal(safeCompareSecret('short', key), false);
  assert.equal(safeCompareSecret(undefined, key), false);
});

test('returns account statistics without leaking password or IP fields', () => {
  const summary = summarizeUser({
    id: 7,
    username: 'Player_7',
    balance: '850.50',
    registered_at: '2026-12-01T10:00:00Z',
    last_login_at: '2026-12-02T10:00:00Z',
    password_verifier: 'secret',
    registered_ip_hash: 'private',
    game_state: { stats: { spins: 20, wins: 8, totalBet: 500, totalPayout: 350 } }
  });
  assert.deepEqual(summary, {
    id: '7', username: 'Player_7', balance: 850.5,
    spins: 20, wins: 8, totalBet: 500, totalPayout: 350, net: -150,
    registeredAt: '2026-12-01T10:00:00Z', lastLoginAt: '2026-12-02T10:00:00Z'
  });
  assert.equal('password_verifier' in summary, false);
  assert.equal('registered_ip_hash' in summary, false);
});

test('normalizes pagination to safe bounded defaults', () => {
  assert.deepEqual(normalizePagination('1000', '-20'), { limit: 100, offset: 0 });
  assert.deepEqual(normalizePagination('abc', '12'), { limit: 50, offset: 12 });
  assert.deepEqual(normalizePagination('10', '99999999'), { limit: 10, offset: 1000000 });
});