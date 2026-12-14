(function attachRouletteWheelCore(root) {
  const EUROPEAN_WHEEL_ORDER = Object.freeze([
    0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
    5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26
  ]);

  function getRouletteWheelStopAngle(number, turns = 7) {
    if (!Number.isInteger(number) || number < 0 || number > 36) {
      throw new RangeError('Roulette result must be an integer from 0 to 36.');
    }
    if (!Number.isInteger(turns) || turns < 1 || turns > 25) {
      throw new RangeError('Wheel turns must be an integer from 1 to 25.');
    }
    const index = EUROPEAN_WHEEL_ORDER.indexOf(number);
    const sectorAngle = 360 / EUROPEAN_WHEEL_ORDER.length;
    const alignmentAngle = ((EUROPEAN_WHEEL_ORDER.length - index) % EUROPEAN_WHEEL_ORDER.length) * sectorAngle;
    return turns * 360 + alignmentAngle;
  }

  function getRouletteSpinPlan(number, turns = 6, durationMs = 4600) {
    if (!Number.isInteger(turns) || turns < 1 || turns > 25) {
      throw new RangeError('Wheel turns must be an integer from 1 to 25.');
    }
    if (!Number.isInteger(durationMs) || durationMs < 100 || durationMs > 12000) {
      throw new RangeError('Animation duration must be an integer from 100 to 12000 milliseconds.');
    }
    return Object.freeze({
      number,
      durationMs,
      wheelStartAngle: 0,
      wheelEndAngle: getRouletteWheelStopAngle(number, turns),
      ballStartAngle: 0,
      ballEndAngle: -turns * 360
    });
  }

  root.LuckyClubRouletteWheelCore = Object.freeze({
    EUROPEAN_WHEEL_ORDER,
    getRouletteWheelStopAngle,
    getRouletteSpinPlan
  });
})(typeof window !== 'undefined' ? window : globalThis);