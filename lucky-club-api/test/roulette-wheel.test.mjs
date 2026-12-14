import test from 'node:test';
import assert from 'node:assert/strict';
import '../../lucky-club/roulette-wheel-core.js';

const { EUROPEAN_WHEEL_ORDER, getRouletteWheelStopAngle, getRouletteSpinPlan } = globalThis.LuckyClubRouletteWheelCore;

test('European wheel order contains all numbers 0 through 36 exactly once', () => {
  assert.equal(EUROPEAN_WHEEL_ORDER.length, 37);
  assert.deepEqual([...EUROPEAN_WHEEL_ORDER].sort((a, b) => a - b), Array.from({ length: 37 }, (_, index) => index));
});

test('European wheel follows the standard single-zero pocket order', () => {
  assert.deepEqual(EUROPEAN_WHEEL_ORDER, [
    0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
    5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26
  ]);
});

test('wheel target angle makes the selected pocket stop under the top pointer', () => {
  const sector = 360 / 37;
  assert.equal(getRouletteWheelStopAngle(0), 7 * 360);
  assert.ok(Math.abs(getRouletteWheelStopAngle(32) - (7 * 360 + 36 * sector)) < 1e-9);
  assert.ok(Math.abs(getRouletteWheelStopAngle(26) - (7 * 360 + sector)) < 1e-9);
  for (let number = 0; number <= 36; number += 1) {
    assert.ok(getRouletteWheelStopAngle(number, 6) >= 6 * 360);
  }
});

test('wheel target calculation rejects invalid outcomes and turn counts', () => {
  assert.throws(() => getRouletteWheelStopAngle(-1), RangeError);
  assert.throws(() => getRouletteWheelStopAngle(37), RangeError);
  assert.throws(() => getRouletteWheelStopAngle(12, 0), RangeError);
});
test('spin plan has a real forward wheel rotation and opposite ball travel', () => {
  const plan = getRouletteSpinPlan(17);
  assert.equal(plan.durationMs, 4600);
  assert.equal(plan.wheelStartAngle, 0);
  assert.ok(plan.wheelEndAngle > 1800);
  assert.equal(plan.ballStartAngle, 0);
  assert.equal(plan.ballEndAngle, -2160);
  assert.equal(plan.number, 17);
});

test('spin plan supports reduced motion without changing the winning pocket', () => {
  const plan = getRouletteSpinPlan(0, 6, 160);
  assert.equal(plan.durationMs, 160);
  assert.equal(plan.wheelEndAngle, 2160);
  assert.equal(plan.ballEndAngle, -2160);
});
