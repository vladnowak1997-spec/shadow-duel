export function shouldShowZeroBalanceChoices(state) {
  if (!state || typeof state !== 'object') return false;
  const balance = Number(state.balance);
  if (!Number.isFinite(balance) || balance > 0) return false;
  return !state.activeBlackjack;
}

export const ZERO_BALANCE_CHOICES = Object.freeze([
  'Заложить квартиру.',
  'Уйти на СВО.',
  'Взять в долг.',
  'Взять в рот.'
]);