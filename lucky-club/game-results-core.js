(function attachLuckyClubGameResults(root) {
  function getWinningPaths(machineId, outcome, grid) {
    if (!outcome || !Array.isArray(grid) || !grid.length || grid.some((row) => !Array.isArray(row))) return [];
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
        if (win && Number.isInteger(win.row)) candidates.push([[win.row, 0], [win.row, 1], [win.row, 2]]);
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
        if (!path.some(([r, c]) => r === row && c === column)) path.push([row, column]);
      }
      return path;
    }).filter((path) => path.length > 1);
  }

  root.LuckyClubGameResultsCore = Object.freeze({ getWinningPaths });
})(typeof window !== 'undefined' ? window : globalThis);
