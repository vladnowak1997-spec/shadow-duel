import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizePublicUser } from '../admin-core.mjs';

test('public player summary exposes game stats but no internal account metadata', () => {
  const result = summarizePublicUser({
    id: 18,
    username: 'LuckyPlayer',
    balance: '125.5',
    password_verifier: 'private-password-hash',
    registered_ip_hash: 'private-ip-hash',
    last_ip_hash: 'private-last-ip-hash',
    registered_at: '2026-12-14T09:00:00Z',
    last_login_at: '2026-12-14T10:00:00Z',
    game_state: { stats: { spins: 44, wins: 12, totalBet: 900, totalPayout: 700 } }
  });

  assert.deepEqual(result, {
    username: 'LuckyPlayer',
    balance: 125.5,
    spins: 44,
    wins: 12,
    totalBet: 900,
    totalPayout: 700,
    net: -200
  });
  for (const privateField of ['id', 'password_verifier', 'registered_ip_hash', 'last_ip_hash', 'registeredAt', 'lastLoginAt']) {
    assert.equal(Object.hasOwn(result, privateField), false);
  }
});

test('public summary safely defaults missing or malformed game statistics', () => {
  assert.deepEqual(summarizePublicUser({ username: 'NewPlayer', balance: '1000', game_state: null }), {
    username: 'NewPlayer',
    balance: 1000,
    spins: 0,
    wins: 0,
    totalBet: 0,
    totalPayout: 0,
    net: 0
  });
});