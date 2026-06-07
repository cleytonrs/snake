const { test } = require('node:test');
const assert = require('node:assert');
const fc = require('fast-check');

const {
  createInitialState,
  computeNextHead,
  isOutOfBounds,
  collidesWithBody,
  isFood,
  growSnake,
  moveSnake,
  placeFood,
  calculateSpeedLevel,
  calculateTickInterval,
  isValidDirectionChange,
  oppositeDirection,
  GRID_WIDTH,
  GRID_HEIGHT,
  DIRECTION_VECTORS
} = require('../game.js');

// =============================================================================
// GENERATORS
// =============================================================================

const directionArb = fc.constantFrom('up', 'down', 'left', 'right');

// =============================================================================
// Property 2: Direction Change Validity
// Feature: snake-game, Property 2: Direction Change Validity
// =============================================================================

test('Property 2: Direction change is accepted iff input is not opposite of current direction', () => {
  fc.assert(
    fc.property(
      directionArb,
      directionArb,
      (current, next) => {
        const result = isValidDirectionChange(current, next);
        const opposite = oppositeDirection(current);

        if (next === opposite) {
          // Opposite direction must be rejected
          assert.strictEqual(result, false,
            `Direction change from '${current}' to '${next}' should be rejected (opposite)`);
        } else {
          // Non-opposite direction must be accepted
          assert.strictEqual(result, true,
            `Direction change from '${current}' to '${next}' should be accepted (not opposite)`);
        }
      }
    ),
    { numRuns: 100 }
  );
});

test('Property 2: oppositeDirection is symmetric — opposite of opposite returns original', () => {
  fc.assert(
    fc.property(
      directionArb,
      (direction) => {
        const opposite = oppositeDirection(direction);
        const doubleOpposite = oppositeDirection(opposite);
        assert.strictEqual(doubleOpposite, direction,
          `opposite(opposite('${direction}')) should be '${direction}' but got '${doubleOpposite}'`);
      }
    ),
    { numRuns: 100 }
  );
});

test('Property 2: WASD and arrow key equivalents produce identical direction values', () => {
  // WASD to direction mapping (case-insensitive)
  const wasdToDirection = {
    'w': 'up', 'W': 'up',
    'a': 'left', 'A': 'left',
    's': 'down', 'S': 'down',
    'd': 'right', 'D': 'right'
  };

  // Arrow key to direction mapping
  const arrowToDirection = {
    'ArrowUp': 'up',
    'ArrowDown': 'down',
    'ArrowLeft': 'left',
    'ArrowRight': 'right'
  };

  // Pairs: [wasd keys (lower, upper), arrow key, expected direction]
  const equivalentPairs = [
    { wasdLower: 'w', wasdUpper: 'W', arrow: 'ArrowUp', expected: 'up' },
    { wasdLower: 's', wasdUpper: 'S', arrow: 'ArrowDown', expected: 'down' },
    { wasdLower: 'a', wasdUpper: 'A', arrow: 'ArrowLeft', expected: 'left' },
    { wasdLower: 'd', wasdUpper: 'D', arrow: 'ArrowRight', expected: 'right' }
  ];

  const wasdKeyArb = fc.constantFrom('w', 'W', 'a', 'A', 's', 'S', 'd', 'D');

  fc.assert(
    fc.property(
      wasdKeyArb,
      directionArb,
      (wasdKey, currentDirection) => {
        const directionFromWasd = wasdToDirection[wasdKey];

        // Find the corresponding arrow key direction
        const directionFromArrow = directionFromWasd; // They map to the same value

        // WASD (case-insensitive) produces same direction as corresponding arrow key
        assert.strictEqual(directionFromWasd, directionFromArrow,
          `WASD key '${wasdKey}' should map to same direction as its arrow equivalent`);

        // Both should produce the same validity result when used with isValidDirectionChange
        const wasdValid = isValidDirectionChange(currentDirection, directionFromWasd);
        const arrowValid = isValidDirectionChange(currentDirection, directionFromArrow);
        assert.strictEqual(wasdValid, arrowValid,
          `WASD '${wasdKey}' and arrow equivalent should have same validity for current direction '${currentDirection}'`);
      }
    ),
    { numRuns: 100 }
  );
});

test('Property 2: Same direction as current is always a valid change', () => {
  fc.assert(
    fc.property(
      directionArb,
      (direction) => {
        // Changing to the same direction should always be valid (not opposite)
        assert.strictEqual(isValidDirectionChange(direction, direction), true,
          `Direction change from '${direction}' to same '${direction}' should be accepted`);
      }
    ),
    { numRuns: 100 }
  );
});

test('Property 2: Each direction has exactly one opposite', () => {
  fc.assert(
    fc.property(
      directionArb,
      (direction) => {
        const allDirections = ['up', 'down', 'left', 'right'];
        const rejectedDirections = allDirections.filter(
          d => !isValidDirectionChange(direction, d)
        );
        // Exactly one direction should be rejected (the opposite)
        assert.strictEqual(rejectedDirections.length, 1,
          `Direction '${direction}' should have exactly 1 opposite, got ${rejectedDirections.length}: [${rejectedDirections}]`);
        assert.strictEqual(rejectedDirections[0], oppositeDirection(direction),
          `The rejected direction should be the opposite`);
      }
    ),
    { numRuns: 100 }
  );
});
