export function getWinTier(payout, bet, net = Number(payout) - Number(bet)) {
  const safePayout = Number(payout);
  const safeBet = Number(bet);
  const safeNet = Number(net);
  if (!Number.isFinite(safePayout) || !Number.isFinite(safeBet) || !Number.isFinite(safeNet)
    || safePayout <= 0 || safeBet <= 0 || safeNet <= 0) return 'none';

  const multiplier = safePayout / safeBet;
  if (multiplier >= 12) return 'mega';
  if (multiplier >= 5) return 'big';
  if (multiplier >= 2) return 'win';
  return 'small';
}

export function getWinCoinCount(tier) {
  return Object.freeze({ none: 0, small: 4, win: 6, big: 9, mega: 12 })[tier] ?? 0;
}

export function getCellRevealDelay(index, columns) {
  if (!Number.isInteger(index) || index < 0) {
    throw new RangeError('Cell index must be a non-negative integer.');
  }
  if (!Number.isInteger(columns) || columns < 1 || columns > 20) {
    throw new RangeError('Column count must be an integer from 1 to 20.');
  }
  const column = index % columns;
  const row = Math.floor(index / columns);
  return column * 85 + row * 24;
}
