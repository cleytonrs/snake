const { test } = require('node:test');
const assert = require('node:assert');
const fc = require('fast-check');

const { collidesWithBody } = require('../game.js');

// =============================================================================
// GENERATORS
// =============================================================================

const positionArb = fc.record({
  row: fc.integer({ min: -5, max: 25 }),
  col: fc.integer({ min: -5, max: 25 })
});

const segmentsArb = fc.array(positionArb, { minLength: 0, maxLength: 30 });

// =============================================================================
// Feature: snake-game, Property 7: Self-Collision Detection
// =============================================================================

test('Property 7: collidesWithBody returns true iff position matches at least one segment', () => {
  fc.assert(
    fc.property(
      positionArb,
      segmentsArb,
      (position, segments) => {
        const result = collidesWithBody(position, segments);

        // Compute expected: position matches at least one segment (same row AND same col)
        const expected = segments.some(
          seg => seg.row === position.row && seg.col === position.col
        );

        assert.strictEqual(result, expected,
          `collidesWithBody({row:${position.row}, col:${position.col}}, [${segments.length} segments]) ` +
          `returned ${result}, expected ${expected}`);
      }
    ),
    { numRuns: 100 }
  );
});
