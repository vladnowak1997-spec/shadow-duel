import { createHmac, createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);
export const INITIAL_BALANCE = 1000;
export const TOP_UP_AMOUNT = 1000;
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function normalizeUsername(value) {
  if (typeof value !== 'string') throw new TypeError('Введите имя пользователя.');
  const username = value.trim();
  if (!/^[a-zA-Z0-9_]{3,24}$/.test(username)) {
    throw new RangeError('Имя пользователя: 3–24 символа, только латинские буквы, цифры и _.');
  }
  return username;
}

export function validatePassword(value) {
  if (typeof value !== 'string' || value.length < 10 || value.length > 128) {
    throw new RangeError('Пароль должен содержать от 10 до 128 символов.');
  }
  return value;
}

export function normalizeIp(value) {
  if (typeof value !== 'string' || !value.trim()) return 'unknown';
  let ip = value.trim().toLowerCase();
  if (ip.startsWith('::ffff:')) ip = ip.slice(7);
  if (ip === '::1') ip = '127.0.0.1';
  return ip.slice(0, 64);
}

export function hashIp(ip, secret) {
  if (typeof secret !== 'string' || secret.length < 32) {
    throw new Error('IP_HASH_SECRET must contain at least 32 characters.');
  }
  return createHmac('sha256', secret).update(normalizeIp(ip)).digest('hex');
}

export async function hashPassword(password) {
  validatePassword(password);
  const salt = randomBytes(16).toString('hex');
  const derived = await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return salt + ':' + Buffer.from(derived).toString('hex');
}

export async function verifyPassword(password, stored) {
  if (typeof password !== 'string' || typeof stored !== 'string') return false;
  const parts = stored.split(':');
  if (parts.length !== 2 || !/^[a-f0-9]{32}$/.test(parts[0]) || !/^[a-f0-9]{128}$/.test(parts[1])) return false;
  const actual = Buffer.from(await scrypt(password, parts[0], 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }));
  const expected = Buffer.from(parts[1], 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function hashSessionToken(token) {
  return createHash('sha256').update(String(token)).digest('hex');
}

export function sanitizeGameState(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const balance = Number(value.balance);
  if (!Number.isFinite(balance) || balance < 0 || balance > 10000000) return null;
  const stats = value.stats && typeof value.stats === 'object' ? value.stats : {};
  const finiteNonNegative = (v) => Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : 0;
  const state = {
    balance: Math.round(balance * 100) / 100,
    machineId: typeof value.machineId === 'string' ? value.machineId.slice(0, 24) : 'classic',
    selectedBet: (() => {
      const bet = Number(value.selectedBet);
      return Number.isFinite(bet) && bet >= 0.01 && bet <= 10000000
        && Math.abs(bet * 100 - Math.round(bet * 100)) < 1e-7
        ? Math.round(bet * 100) / 100
        : 20;
    })(),
    selectedSpinCount: [1, 2, 5, 10].includes(Number(value.selectedSpinCount)) ? Number(value.selectedSpinCount) : 1,
    stats: {
      spins: finiteNonNegative(stats.spins),
      wins: finiteNonNegative(stats.wins),
      totalBet: finiteNonNegative(stats.totalBet),
      totalPayout: finiteNonNegative(stats.totalPayout)
    },
    history: Array.isArray(value.history) ? value.history.slice(0, 20) : [],
    activeBlackjack: value.activeBlackjack && typeof value.activeBlackjack === 'object' ? value.activeBlackjack : null,
    lastBlackjack: value.lastBlackjack && typeof value.lastBlackjack === 'object' ? value.lastBlackjack : null,
    rouletteSelection: value.rouletteSelection && typeof value.rouletteSelection === 'object' ? value.rouletteSelection : { type: 'number', value: 17 },
    lastRoulette: value.lastRoulette && typeof value.lastRoulette === 'object' ? value.lastRoulette : null
  };
  if (Buffer.byteLength(JSON.stringify(state), 'utf8') > 24000) return null;
  return state;
}

export function makePublicUser(row, currentIpHash) {
  return {
    id: String(row.id),
    username: row.username,
    balance: Number(row.balance),
    registeredAt: row.registered_at,
    lastLoginAt: row.last_login_at,
    ipMatch: Boolean(currentIpHash && row.registered_ip_hash === currentIpHash)
  };
}