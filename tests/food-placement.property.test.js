/**
 * Property 4: Food Placement Invariant
 *
 * For any snake configuration on the 20×20 grid where at least one empty cell exists,
 * placing food SHALL always produce a position that is not occupied by any snake segment
 * and lies within the grid boundaries (row 0-19, col 0-19).
 */

'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const fc = require('fast-check');
const { placeFood, GRID_WIDTH, GRID_HEIGHT } = require('../game.js');

// Generator: random snake segment (row 0-19, col 0-19)
const segmentArb = fc.record({
  row: fc.integer({ min: 0, max: GRID_HEIGHT - 1 }),
  col: fc.integer({ min: 0, max: GRID_WIDTH - 1 })
});

// Generator: random snake of length 1 to 399 (leaves at least 1 empty cell on 20×20 = 400 cells)
const snakeArb = fc.array(segmentArb, { minLength: 1, maxLength: 399 });

test('Feature: snake-game, Property 4: Food Placement Invariant', async (t) => {
  await t.test('placed food is never on a snake segment and is within bounds', () => {
    fc.assert(
      fc.property(snakeArb, (snake) => {
        const food = placeFood(snake, GRID_WIDTH, GRID_HEIGHT);

        // Food must not be null (at least one empty cell exists since snake length <= 399)
        assert.notStrictEqual(food, null, 'Food should not be null when empty cells exist');

        // Food must be within grid bounds
        assert.ok(food.row >= 0 && food.row <= 19,
          `Food row ${food.row} must be within bounds [0, 19]`);
        assert.ok(food.col >= 0 && food.col <= 19,
          `Food col ${food.col} must be within bounds [0, 19]`);

        // Food must not overlap any snake segment
        const overlaps = snake.some(
          (segment) => segment.row === food.row && segment.col === food.col
        );
        assert.strictEqual(overlaps, false,
          `Food at (${food.row}, ${food.col}) must not overlap any snake segment`);
      }),
      { numRuns: 100 }
    );
  });
});
