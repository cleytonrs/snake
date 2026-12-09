'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const fc = require('fast-check');
const { swipeToDirection, SWIPE_MIN_DISTANCE } = require('../game.js');

/**
 * Feature: snake-game, touch input: Swipe Gesture to Direction
 *
 * A swipe whose dominant-axis displacement is at least SWIPE_MIN_DISTANCE SHALL map
 * to the direction of that axis (screen y grows downwards). Shorter gestures are
 * treated as taps and SHALL return null.
 */

const distanceArb = fc.integer({ min: SWIPE_MIN_DISTANCE, max: 2000 });

test('Unit: basic swipes map to the expected direction', () => {
  assert.strictEqual(swipeToDirection(100, 0), 'right');
  assert.strictEqual(swipeToDirection(-100, 0), 'left');
  assert.strictEqual(swipeToDirection(0, 100), 'down');
  assert.strictEqual(swipeToDirection(0, -100), 'up');
});

test('Unit: short gestures (taps) return null', () => {
  assert.strictEqual(swipeToDirection(0, 0), null);
  assert.strictEqual(swipeToDirection(SWIPE_MIN_DISTANCE - 1, 0), null);
  assert.strictEqual(swipeToDirection(0, -(SWIPE_MIN_DISTANCE - 1)), null);
});

test('Property: horizontal-dominant swipes map to left/right', () => {
  fc.assert(
    fc.property(distanceArb, fc.boolean(), fc.double({ min: 0, max: 0.99, noNaN: true }), fc.boolean(),
      (dist, toRight, ratio, yDown) => {
        const dx = toRight ? dist : -dist;
        const dy = (yDown ? 1 : -1) * Math.floor(dist * ratio);
        assert.strictEqual(swipeToDirection(dx, dy), toRight ? 'right' : 'left');
      }),
    { numRuns: 200 }
  );
});

test('Property: vertical-dominant swipes map to up/down', () => {
  fc.assert(
    fc.property(distanceArb, fc.boolean(), fc.double({ min: 0, max: 0.99, noNaN: true }), fc.boolean(),
      (dist, toDown, ratio, xRight) => {
        const dy = toDown ? dist : -dist;
        const dx = (xRight ? 1 : -1) * Math.floor(dist * ratio);
        assert.strictEqual(swipeToDirection(dx, dy), toDown ? 'down' : 'up');
      }),
    { numRuns: 200 }
  );
});

test('Property: gestures below the threshold on both axes return null', () => {
  const shortArb = fc.integer({ min: -(SWIPE_MIN_DISTANCE - 1), max: SWIPE_MIN_DISTANCE - 1 });
  fc.assert(
    fc.property(shortArb, shortArb, (dx, dy) => {
      assert.strictEqual(swipeToDirection(dx, dy), null);
    }),
    { numRuns: 200 }
  );
});
