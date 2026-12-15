(function attachLuckyClubBetControls(root) {
  const MAX_STAKE = 10000000;

  function isValidStoredStake(value) {
    const amount = Number(value);
    return Number.isFinite(amount) && amount >= 0.01 && amount <= MAX_STAKE
      && Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-7;
  }

  function parseStakeInput(value, balance) {
    const raw = String(value ?? '').trim().replace(',', '.');
    if (!/^\\d+(?:\\.\\d{1,2})?$/.test(raw)) {
      throw new TypeError('Введите ставку числом: от 0,01 до 10 000 000 кредитов.');
    }
    const amount = Number(raw);
    if (!isValidStoredStake(amount)) {
      throw new RangeError('Ставка должна быть от 0,01 до 10 000 000 кредитов, не более двух знаков после запятой.');
    }
    const available = Number(balance);
    if (!Number.isFinite(available) || amount > available + 1e-8) {
      throw new RangeError('Ставка не может превышать текущий баланс.');
    }
    return Math.round(amount * 100) / 100;
  }

  function formatStakeInput(value) {
    const amount = Number(value);
    if (!Number.isFinite(amount) || amount <= 0) return '20';
    return amount.toFixed(2).replace(/\\.?0+$/, '');
  }

  root.LuckyClubBetControls = Object.freeze({
    MAX_STAKE,
    isValidStoredStake,
    parseStakeInput,
    formatStakeInput
  });
})(typeof window !== 'undefined' ? window : globalThis);
