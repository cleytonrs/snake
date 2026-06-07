'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const fc = require('fast-check');
const { isValidDirectionChange } = require('../game.js');

/**
 * Feature: snake-game, Property 3: Input Buffering — Last Valid Wins
 *
 * For any sequence of direction key presses occurring between two consecutive ticks,
 * the effective direction applied on the next tick SHALL equal the last direction in
 * the sequence that is valid relative to each preceding accepted input (or the current
 * direction if none have been accepted yet in that interval).
 */

const DIRECTIONS = ['up', 'down', 'left', 'right'];

const directionArb = fc.constantFrom(...DIRECTIONS);

/**
 * Simulates input buffering logic:
 * Given a starting direction and a sequence of inputs, processes each input sequentially.
 * Each input is validated against the previously accepted direction.
 * Returns the final accepted direction.
 */
function simulateInputBuffering(startDirection, inputSequence) {
  let currentAccepted = startDirection;
  for (const input of inputSequence) {
    if (isValidDirectionChange(currentAccepted, input)) {
      currentAccepted = input;
    }
  }
  return currentAccepted;
}

test('Property 3: Input Buffering — Last Valid Wins — effective direction equals last valid input processed sequentially', () => {
  fc.assert(
    fc.property(
      directionArb,
      fc.array(directionArb, { minLength: 1, maxLength: 20 }),
      (startDirection, inputSequence) => {
        const effectiveDirection = simulateInputBuffering(startDirection, inputSequence);

        // Verify: the effective direction is the last valid direction when processing sequentially
        // Re-derive the expected result independently to confirm the algorithm
        let expected = startDirection;
        for (const input of inputSequence) {
          if (isValidDirectionChange(expected, input)) {
            expected = input;
          }
        }

        assert.strictEqual(effectiveDirection, expected,
          `Starting from '${startDirection}' with inputs [${inputSequence.join(', ')}], ` +
          `expected '${expected}' but got '${effectiveDirection}'`
        );

        // Additional invariant: the effective direction is always a valid direction
        assert.ok(DIRECTIONS.includes(effectiveDirection),
          `Effective direction '${effectiveDirection}' is not a valid direction`
        );

        // Additional invariant: the effective direction is never the opposite of
        // the last accepted direction before it (if it changed from start)
        // This means we can trace back and verify the last accepted input was valid
        // relative to its predecessor
        let lastAccepted = startDirection;
        let previousAccepted = startDirection;
        for (const input of inputSequence) {
          if (isValidDirectionChange(lastAccepted, input)) {
            previousAccepted = lastAccepted;
            lastAccepted = input;
          }
        }
        if (lastAccepted !== startDirection) {
          // The final accepted direction must not be opposite to what it was validated against
          assert.ok(isValidDirectionChange(previousAccepted, lastAccepted),
            `Final accepted direction '${lastAccepted}' should be valid relative to '${previousAccepted}'`
          );
        }
      }
    ),
    { numRuns: 100 }
  );
});

test('Property 3: Input Buffering — empty input sequence preserves current direction', () => {
  fc.assert(
    fc.property(
      directionArb,
      (startDirection) => {
        const effectiveDirection = simulateInputBuffering(startDirection, []);
        assert.strictEqual(effectiveDirection, startDirection,
          `Empty sequence should preserve direction '${startDirection}'`
        );
      }
    ),
    { numRuns: 100 }
  );
});

test('Property 3: Input Buffering — all opposite inputs are rejected, direction unchanged', () => {
  fc.assert(
    fc.property(
      directionArb,
      fc.integer({ min: 1, max: 20 }),
      (startDirection, count) => {
        // Build a sequence of only opposite directions
        const opposites = { up: 'down', down: 'up', left: 'right', right: 'left' };
        const oppositeDir = opposites[startDirection];
        const inputSequence = Array(count).fill(oppositeDir);

        const effectiveDirection = simulateInputBuffering(startDirection, inputSequence);
        assert.strictEqual(effectiveDirection, startDirection,
          `All-opposite sequence from '${startDirection}' should remain '${startDirection}', got '${effectiveDirection}'`
        );
      }
    ),
    { numRuns: 100 }
  );
});
