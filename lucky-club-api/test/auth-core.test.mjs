import test from 'node:test';
import assert from 'node:assert/strict';
import { hashIp, hashPassword, verifyPassword, normalizeIp, normalizeUsername, validatePassword, hashSessionToken, sanitizeGameState } from '../auth-core.mjs';

test('normalizes valid usernames and rejects invalid ones', () => {
  assert.equal(normalizeUsername('  Player_7 '), 'Player_7');
  assert.throws(() => normalizeUsername('ab'));
  assert.throws(() => normalizeUsername('имя пользователя'));
});

test('requires a sufficiently long password', () => {
  assert.equal(validatePassword('long-password'), 'long-password');
  assert.throws(() => validatePassword('short'));
  assert.throws(() => validatePassword('x'.repeat(129)));
});

test('hashes IP addresses with a secret and normalizes IPv4-mapped IPv6', () => {
  assert.equal(normalizeIp('::ffff:192.0.2.1'), '192.0.2.1');
  assert.equal(hashIp('::ffff:192.0.2.1', 's'.repeat(40)), hashIp('192.0.2.1', 's'.repeat(40)));
  assert.notEqual(hashIp('192.0.2.1', 's'.repeat(40)), hashIp('192.0.2.1', 't'.repeat(40)));
  assert.throws(() => hashIp('192.0.2.1', 'short-secret'));
});

test('stores password verifier instead of plain password', async () => {
  const stored = await hashPassword('correct horse battery');
  assert.notEqual(stored, 'correct horse battery');
  assert.equal(await verifyPassword('correct horse battery', stored), true);
  assert.equal(await verifyPassword('wrong password', stored), false);
});

test('hashes session tokens before database storage', () => {
  assert.notEqual(hashSessionToken('token-value'), 'token-value');
  assert.equal(hashSessionToken('token-value'), hashSessionToken('token-value'));
});

test('sanitizes game state and rejects invalid or oversized state', () => {
  const state = sanitizeGameState({ balance: 250.5, selectedBet: 50, selectedSpinCount: 5, stats: { spins: 3 }, history: [{ net: 20 }] });
  assert.equal(state.balance, 250.5);
  assert.equal(state.selectedBet, 50);
  assert.equal(state.selectedSpinCount, 5);
  assert.equal(state.stats.spins, 3);
  assert.equal(sanitizeGameState({ balance: -1 }), null);
  assert.equal(sanitizeGameState({ balance: 10000001 }), null);
  assert.equal(sanitizeGameState({ balance: 1000, history: ['x'.repeat(30000)] }), null);
});

test('preserves valid custom stakes with cents and replaces invalid stored stakes', () => {
  assert.equal(sanitizeGameState({ balance: 250.75, selectedBet: 12.35 }).selectedBet, 12.35);
  assert.equal(sanitizeGameState({ balance: 250.75, selectedBet: 0.01 }).selectedBet, 0.01);
  assert.equal(sanitizeGameState({ balance: 250.75, selectedBet: 0 }).selectedBet, 20);
  assert.equal(sanitizeGameState({ balance: 250.75, selectedBet: 12.345 }).selectedBet, 20);
  assert.equal(sanitizeGameState({ balance: 250.75, selectedBet: 10000001 }).selectedBet, 20);
});
