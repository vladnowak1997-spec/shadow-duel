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

export function getWinningPaths(machineId, outcome, grid) {
  if (!outcome || !Array.isArray(grid) || !grid.length
    || grid.some((row) => !Array.isArray(row))) return [];

  const rowCount = grid.length;
  const columnCount = Math.max(0, ...grid.map((row) => row.length));
  const candidates = [];

  if (machineId === 'neon' && Array.isArray(outcome.wins)) {
    for (const win of outcome.wins) {
      if (win && Array.isArray(win.cells)) candidates.push(win.cells);
    }
  } else if (machineId === 'sevens' && Number(outcome.linePayout) > 0) {
    candidates.push([[1, 0], [1, 1], [1, 2]]);
  } else if (machineId === 'wheel' && Array.isArray(outcome.lineWins)) {
    for (const win of outcome.lineWins) {
      if (win && Number.isInteger(win.row)) {
        candidates.push([[win.row, 0], [win.row, 1], [win.row, 2]]);
      }
    }
  }

  return candidates.map((candidate) => {
    const path = [];
    for (const cell of candidate) {
      if (!Array.isArray(cell) || cell.length < 2) continue;
      const [row, column] = cell;
      if (!Number.isInteger(row) || !Number.isInteger(column)
        || row < 0 || row >= rowCount || column < 0 || column >= columnCount
        || !grid[row] || column >= grid[row].length) continue;
      const point = [row, column];
      if (!path.some(([r, c]) => r === row && c === column)) path.push(point);
    }
    return path;
  }).filter((path) => path.length > 1);
}
