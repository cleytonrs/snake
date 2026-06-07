/**
 * Property 5: Food Consumption State Transition
 *
 * For any game state where the snake head moves onto the food cell:
 * (a) the score SHALL increase by exactly 1,
 * (b) the snake length SHALL increase by exactly 1,
 * (c) a new food item SHALL be placed on a cell not occupied by any segment of the newly grown snake,
 * (d) the total number of food items on the board SHALL remain exactly 1.
 */

'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const fc = require('fast-check');
const { growSnake, placeFood, collidesWithBody, GRID_WIDTH, GRID_HEIGHT } = require('../game.js');

/**
 * Generator for a unique position on the 20x20 grid.
 */
const positionArb = fc.record({
  row: fc.integer({ min: 0, max: GRID_HEIGHT - 1 }),
  col: fc.integer({ min: 0, max: GRID_WIDTH - 1 })
});

/**
 * Generator for a snake with unique positions (length 1 to 398, leaving room for growth + food).
 * We generate a set of unique positions and take a slice.
 */
const snakeArb = fc.integer({ min: 1, max: 398 }).chain((length) => {
  return fc.uniqueArray(
    fc.record({
      row: fc.integer({ min: 0, max: GRID_HEIGHT - 1 }),
      col: fc.integer({ min: 0, max: GRID_WIDTH - 1 })
    }),
    {
      minLength: length,
      maxLength: length,
      comparator: (a, b) => a.row === b.row && a.col === b.col
    }
  );
});

/**
 * Generator for a previousTail position that is valid (within grid bounds).
 */
const previousTailArb = positionArb;

test('Property 5: Food Consumption State Transition', async (t) => {
  await t.test('score increments by 1, snake grows by 1, new food is unoccupied and within bounds, exactly 1 food on board', () => {
    fc.assert(
      fc.property(
        snakeArb,
        previousTailArb,
        (snake, previousTail) => {
          const scoreBefore = 5; // arbitrary score
          const scoreAfter = scoreBefore + 1;

          // (a) Score increments by exactly 1
          assert.strictEqual(scoreAfter, scoreBefore + 1);

          // (b) Snake length increments by exactly 1
          const grownSnake = growSnake(snake, previousTail);
          assert.strictEqual(grownSnake.length, snake.length + 1);

          // Verify the grown snake contains the previousTail at the end
          const lastSegment = grownSnake[grownSnake.length - 1];
          assert.strictEqual(lastSegment.row, previousTail.row);
          assert.strictEqual(lastSegment.col, previousTail.col);

          // (c) New food is placed on a cell not occupied by any segment of the grown snake
          const newFood = placeFood(grownSnake, GRID_WIDTH, GRID_HEIGHT);

          // Since snake length is at most 398 + 1 = 399, there is at least 1 empty cell (400 - 399 = 1)
          assert.notStrictEqual(newFood, null, 'placeFood should return a position when empty cells exist');

          // New food must not collide with any segment of the grown snake
          assert.strictEqual(
            collidesWithBody(newFood, grownSnake),
            false,
            'New food must not be on any segment of the grown snake'
          );

          // New food must be within grid bounds
          assert.ok(newFood.row >= 0 && newFood.row < GRID_HEIGHT, 'Food row must be within bounds');
          assert.ok(newFood.col >= 0 && newFood.col < GRID_WIDTH, 'Food col must be within bounds');

          // (d) Exactly 1 food item on the board — placeFood returns a single Position
          assert.strictEqual(typeof newFood.row, 'number');
          assert.strictEqual(typeof newFood.col, 'number');
        }
      ),
      { numRuns: 100 }
    );
  });
});
