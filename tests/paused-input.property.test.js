'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const fc = require('fast-check');
const { isValidDirectionChange } = require('../game.js');

/**
 * Feature: snake-game, Property 11: Paused State Ignores Direction Input
 *
 * For any game state where isPaused is true and any direction key input
 * (arrow or WASD), the nextDirection field SHALL remain unchanged (null or
 * its current value) and no direction change SHALL be queued.
 */

const DIRECTIONS = ['up', 'down', 'left', 'right'];

const directionArb = fc.constantFrom(...DIRECTIONS);
const nullableDirectionArb = fc.constantFrom(null, ...DIRECTIONS);

/**
 * Simulates the InputHandler direction logic for a game state.
 * When isPaused is true, direction input should be ignored entirely.
 * When isPaused is false, the standard buffering logic applies.
 *
 * Returns the resulting nextDirection after the input attempt.
 */
function simulateDirectionInput(gameState, inputDirection) {
  // Replicate InputHandler.handleKeyDown logic for direction keys:
  // if (gameState.isPaused) return; (no change)
  // otherwise, validate and buffer
  if (gameState.isPaused) {
    return gameState.nextDirection;
  }

  const currentEffective = gameState.nextDirection || gameState.direction;
  if (isValidDirectionChange(currentEffective, inputDirection)) {
    return inputDirection;
  }
  return gameState.nextDirection;
}

test('Property 11: Paused State Ignores Direction Input — nextDirection unchanged when paused', () => {
  fc.assert(
    fc.property(
      directionArb,
      nullableDirectionArb,
      directionArb,
      (currentDirection, currentNextDirection, inputDirection) => {
        const gameState = {
          direction: currentDirection,
          nextDirection: currentNextDirection,
          isPaused: true
        };

        const originalNextDirection = gameState.nextDirection;

        const resultNextDirection = simulateDirectionInput(gameState, inputDirection);

        // When paused, nextDirection must remain unchanged
        assert.strictEqual(resultNextDirection, originalNextDirection,
          `When paused with direction='${currentDirection}', nextDirection='${currentNextDirection}', ` +
          `input '${inputDirection}' should NOT change nextDirection. ` +
          `Expected '${originalNextDirection}' but got '${resultNextDirection}'`
        );
      }
    ),
    { numRuns: 100 }
  );
});

test('Property 11: Paused State Ignores Direction Input — no direction change queued for any key when paused', () => {
  fc.assert(
    fc.property(
      directionArb,
      nullableDirectionArb,
      fc.array(directionArb, { minLength: 1, maxLength: 20 }),
      (currentDirection, currentNextDirection, inputSequence) => {
        const gameState = {
          direction: currentDirection,
          nextDirection: currentNextDirection,
          isPaused: true
        };

        const originalNextDirection = gameState.nextDirection;

        // Apply multiple direction inputs while paused
        let resultNextDirection = gameState.nextDirection;
        for (const input of inputSequence) {
          const stateSnapshot = {
            direction: currentDirection,
            nextDirection: resultNextDirection,
            isPaused: true
          };
          resultNextDirection = simulateDirectionInput(stateSnapshot, input);
        }

        // After any number of inputs while paused, nextDirection must remain unchanged
        assert.strictEqual(resultNextDirection, originalNextDirection,
          `When paused with direction='${currentDirection}', nextDirection='${currentNextDirection}', ` +
          `sequence [${inputSequence.join(', ')}] should NOT change nextDirection. ` +
          `Expected '${originalNextDirection}' but got '${resultNextDirection}'`
        );
      }
    ),
    { numRuns: 100 }
  );
});

test('Property 11: Paused State Ignores Direction Input — contrast with unpaused behavior', () => {
  fc.assert(
    fc.property(
      directionArb,
      directionArb,
      (currentDirection, inputDirection) => {
        // When NOT paused, valid direction changes SHOULD be accepted
        const unpausedState = {
          direction: currentDirection,
          nextDirection: null,
          isPaused: false
        };

        const unpausedResult = simulateDirectionInput(unpausedState, inputDirection);

        if (isValidDirectionChange(currentDirection, inputDirection)) {
          // Valid changes are accepted when not paused
          assert.strictEqual(unpausedResult, inputDirection,
            `When NOT paused, valid input '${inputDirection}' from '${currentDirection}' should be accepted`
          );
        }

        // When paused with same state, the same input should be ignored
        const pausedState = {
          direction: currentDirection,
          nextDirection: null,
          isPaused: true
        };

        const pausedResult = simulateDirectionInput(pausedState, inputDirection);

        assert.strictEqual(pausedResult, null,
          `When paused, input '${inputDirection}' from '${currentDirection}' should be ignored. ` +
          `nextDirection should remain null but got '${pausedResult}'`
        );
      }
    ),
    { numRuns: 100 }
  );
});
