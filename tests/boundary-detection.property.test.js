/**
 * Property 6: Boundary Detection
 *
 * For any position, isOutOfBounds SHALL return true if and only if
 * row < 0 OR row > 19 OR col < 0 OR col > 19.
 */

'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const fc = require('fast-check');
const { isOutOfBounds } = require('../game.js');

test('Property 6: Boundary Detection - isOutOfBounds returns true iff position is outside 20x20 grid', () => {
  fc.assert(
    fc.property(
      fc.integer({ min: -100, max: 100 }),
      fc.integer({ min: -100, max: 100 }),
      (row, col) => {
        const position = { row, col };
        const expected = row < 0 || row > 19 || col < 0 || col > 19;
        const result = isOutOfBounds(position);

        assert.strictEqual(
          result,
          expected,
          `isOutOfBounds({row: ${row}, col: ${col}}) returned ${result}, expected ${expected}`
        );
      }
    ),
    { numRuns: 100 }
  );
});
