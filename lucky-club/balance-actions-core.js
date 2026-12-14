(function attachBalanceActions(root) {
  function resetVirtualBalance(state) {
    if (!state || typeof state !== 'object' || Array.isArray(state)) {
      throw new TypeError('Game state must be an object.');
    }
    return { ...state, balance: 0 };
  }

  root.LuckyClubBalanceActions = Object.freeze({ resetVirtualBalance });
})(typeof window !== 'undefined' ? window : globalThis);