'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const fc = require('fast-check');
const { calculateSpeedLevel, calculateTickInterval } = require('../game.js');

/**
 * Property 8: Speed Progression Formula
 *
 * For any score value (0 to 397), the speed level SHALL equal
 * min(floor(score / 5) + 1, 10), and the tick interval SHALL equal
 * 200 - (speedLevel - 1) * 15 milliseconds, always yielding a value
 * between 65ms and 200ms inclusive.
 */
test('Feature: snake-game, Property 8: Speed Progression Formula', function (t) {
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 397 }),
      function (score) {
        const expectedSpeedLevel = Math.min(Math.floor(score / 5) + 1, 10);
        const actualSpeedLevel = calculateSpeedLevel(score);

        // Verify speed level matches the formula
        assert.strictEqual(
          actualSpeedLevel,
          expectedSpeedLevel,
          `calculateSpeedLevel(${score}) should be ${expectedSpeedLevel}, got ${actualSpeedLevel}`
        );

        // Verify tick interval matches the formula
        const expectedTickInterval = 200 - (actualSpeedLevel - 1) * 15;
        const actualTickInterval = calculateTickInterval(actualSpeedLevel);

        assert.strictEqual(
          actualTickInterval,
          expectedTickInterval,
          `calculateTickInterval(${actualSpeedLevel}) should be ${expectedTickInterval}, got ${actualTickInterval}`
        );

        // Verify tick interval is always between 65ms and 200ms inclusive
        assert.ok(
          actualTickInterval >= 65 && actualTickInterval <= 200,
          `Tick interval ${actualTickInterval} must be between 65ms and 200ms inclusive`
        );
      }
    ),
    { numRuns: 100 }
  );
});
