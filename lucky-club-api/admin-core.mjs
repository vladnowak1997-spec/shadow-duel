import { timingSafeEqual } from 'node:crypto';

export function safeCompareSecret(candidate, expected) {
  if (typeof candidate !== 'string' || typeof expected !== 'string') return false;
  if (candidate.length < 32 || expected.length < 32) return false;
  const a = Buffer.from(candidate, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

export function summarizeUser(row) {
  const state = row?.game_state && typeof row.game_state === 'object' ? row.game_state : {};
  const stats = state.stats && typeof state.stats === 'object' ? state.stats : {};
  const nonNegative = (value) => Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : 0;
  const totalBet = nonNegative(stats.totalBet);
  const totalPayout = nonNegative(stats.totalPayout);
  return {
    id: String(row.id),
    username: String(row.username || ''),
    balance: Number.isFinite(Number(row.balance)) ? Number(row.balance) : 0,
    spins: nonNegative(stats.spins),
    wins: nonNegative(stats.wins),
    totalBet,
    totalPayout,
    net: Math.round((totalPayout - totalBet) * 100) / 100,
    registeredAt: row.registered_at || null,
    lastLoginAt: row.last_login_at || null
  };
}

export function summarizePublicUser(row) {
  const summary = summarizeUser(row);
  return {
    username: summary.username,
    balance: summary.balance,
    spins: summary.spins,
    wins: summary.wins,
    totalBet: summary.totalBet,
    totalPayout: summary.totalPayout,
    net: summary.net
  };
}

export function normalizePagination(limitValue, offsetValue) {
  const rawLimit = Number(limitValue);
  const rawOffset = Number(offsetValue);
  const limit = Number.isInteger(rawLimit) ? Math.min(100, Math.max(1, rawLimit)) : 50;
  const offset = Number.isInteger(rawOffset) ? Math.max(0, Math.min(1000000, rawOffset)) : 0;
  return { limit, offset };
}