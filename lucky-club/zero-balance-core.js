export function shouldShowZeroBalanceChoices(state) {
  if (!state || typeof state !== 'object') return false;
  const balance = Number(state.balance);
  const selectedBet = Number(state.selectedBet);
  if (!Number.isFinite(balance) || balance < 0) return false;
  const minimumRequired = Number.isFinite(selectedBet) && selectedBet > 0 ? selectedBet : 10;
  return balance < minimumRequired && !state.activeBlackjack;
}

export const ZERO_BALANCE_CHOICES = Object.freeze([
  'Заложить квартиру.',
  'Уйти на СВО.',
  'Взять в долг.',
  'Взять в рот.'
]);