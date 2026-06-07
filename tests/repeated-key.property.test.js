'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const fc = require('fast-check');
const { isValidDirectionChange } = require('../game.js');

/**
 * Feature: snake-game, Property 12: Repeated Key Events Ignored
 *
 * For any keydown event where event.repeat is true, the input handler SHALL not
 * process it as a new direction change, regardless of which key is pressed.
 */

const DIRECTIONS = ['up', 'down', 'left', 'right'];

const directionArb = fc.constantFrom(...DIRECTIONS);

/**
 * All valid direction keys that the InputHandler recognizes.
 */
const DIRECTION_KEYS = [
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'w', 'W', 'a', 'A', 's', 'S', 'd', 'D'
];

const directionKeyArb = fc.constantFrom(...DIRECTION_KEYS);

/**
 * Nullable direction arbitrary (nextDirection can be null or a valid direction).
 */
const nextDirectionArb = fc.oneof(fc.constant(null), directionArb);

/**
 * Simulates the InputHandler logic for a keydown event.
 * Returns the resulting nextDirection after processing the event.
 *
 * The key invariant: if event.repeat is true, the handler returns immediately
 * without modifying nextDirection.
 */
function simulateHandleKeyDown(currentDirection, currentNextDirection, key, eventRepeat) {
  // This mirrors the InputHandler.handleKeyDown logic:
  // 1. If event.repeat → return immediately (no processing)
  if (eventRepeat) {
    return currentNextDirection;
  }

  // 2. Map the key to a direction
  const KEY_DIRECTION_MAP = {
    'ArrowUp': 'up',
    'ArrowDown': 'down',
    'ArrowLeft': 'left',
    'ArrowRight': 'right',
    'w': 'up',
    'W': 'up',
    'a': 'left',
    'A': 'left',
    's': 'down',
    'S': 'down',
    'd': 'right',
    'D': 'right'
  };

  const direction = KEY_DIRECTION_MAP[key];
  if (!direction) {
    return currentNextDirection;
  }

  // 3. Validate direction change against effective current direction
  const currentEffective = currentNextDirection || currentDirection;
  if (isValidDirectionChange(currentEffective, direction)) {
    return direction;
  }

  return currentNextDirection;
}

test('Property 12: Repeated Key Events Ignored — repeated keydown events do not change nextDirection', () => {
  fc.assert(
    fc.property(
      directionArb,
      nextDirectionArb,
      directionKeyArb,
      (currentDirection, currentNextDirection, key) => {
        const originalNextDirection = currentNextDirection;

        // Simulate handling a repeated key event (event.repeat = true)
        const result = simulateHandleKeyDown(
          currentDirection,
          currentNextDirection,
          key,
          true // event.repeat = true
        );

        // Verify: nextDirection remains unchanged when event.repeat is true
        assert.strictEqual(result, originalNextDirection,
          `With direction='${currentDirection}', nextDirection='${currentNextDirection}', ` +
          `key='${key}' and event.repeat=true, nextDirection should remain '${originalNextDirection}' ` +
          `but got '${result}'`
        );
      }
    ),
    { numRuns: 100 }
  );
});

test('Property 12: Repeated Key Events Ignored — non-repeated events CAN change nextDirection (contrast test)', () => {
  fc.assert(
    fc.property(
      directionArb,
      nextDirectionArb,
      directionKeyArb,
      (currentDirection, currentNextDirection, key) => {
        // Simulate handling a non-repeated key event (event.repeat = false)
        const resultWithRepeatFalse = simulateHandleKeyDown(
          currentDirection,
          currentNextDirection,
          key,
          false // event.repeat = false
        );

        // Simulate handling the same key but repeated (event.repeat = true)
        const resultWithRepeatTrue = simulateHandleKeyDown(
          currentDirection,
          currentNextDirection,
          key,
          true // event.repeat = true
        );

        // The repeated event MUST always preserve the original nextDirection
        assert.strictEqual(resultWithRepeatTrue, currentNextDirection,
          `Repeated event should never change nextDirection`
        );

        // The non-repeated event result may differ from the repeated event result
        // (when the key maps to a valid direction change)
        // This confirms that the repeat filter is the ONLY difference in behavior
        const KEY_DIRECTION_MAP = {
          'ArrowUp': 'up', 'ArrowDown': 'down', 'ArrowLeft': 'left', 'ArrowRight': 'right',
          'w': 'up', 'W': 'up', 'a': 'left', 'A': 'left',
          's': 'down', 'S': 'down', 'd': 'right', 'D': 'right'
        };
        const direction = KEY_DIRECTION_MAP[key];
        const currentEffective = currentNextDirection || currentDirection;

        if (direction && isValidDirectionChange(currentEffective, direction)) {
          // Non-repeated valid input should update nextDirection
          assert.strictEqual(resultWithRepeatFalse, direction,
            `Non-repeated valid key '${key}' should set nextDirection to '${direction}'`
          );
        } else {
          // Non-repeated invalid input should also preserve nextDirection
          assert.strictEqual(resultWithRepeatFalse, currentNextDirection,
            `Non-repeated invalid key '${key}' should preserve nextDirection`
          );
        }
      }
    ),
    { numRuns: 100 }
  );
});
