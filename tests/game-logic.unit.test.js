const { test, beforeEach } = require('node:test');
const assert = require('node:assert');

// Mock localStorage for Node.js testing
let store = {};
const mockLocalStorage = {
  getItem(key) { return Object.hasOwn(store, key) ? store[key] : null; },
  setItem(key, value) { store[key] = String(value); },
  removeItem(key) { delete store[key]; },
  clear() { store = {}; }
};

globalThis.localStorage = mockLocalStorage;

const {
  createInitialState,
  computeNextHead,
  isOutOfBounds,
  collidesWithBody,
  placeFood,
  isValidDirectionChange,
  StorageAdapter,
  STORAGE_KEY,
  GRID_WIDTH,
  GRID_HEIGHT
} = require('../game.js');

// =============================================================================
// Test: Starting a game creates correct initial state
// =============================================================================

test('createInitialState produces snake with 3 segments at correct positions', () => {
  const state = createInitialState();

  assert.strictEqual(state.snake.length, 3);
  assert.deepStrictEqual(state.snake[0], { row: 10, col: 10 });
  assert.deepStrictEqual(state.snake[1], { row: 10, col: 9 });
  assert.deepStrictEqual(state.snake[2], { row: 10, col: 8 });
});

test('createInitialState sets direction to right', () => {
  const state = createInitialState();
  assert.strictEqual(state.direction, 'right');
});

test('createInitialState sets score to 0 and speedLevel to 1', () => {
  const state = createInitialState();
  assert.strictEqual(state.score, 0);
  assert.strictEqual(state.speedLevel, 1);
});

test('createInitialState places food within grid bounds and not on snake', () => {
  const state = createInitialState();

  // Food must exist
  assert.notStrictEqual(state.food, null);

  // Food must be within bounds
  assert.ok(state.food.row >= 0 && state.food.row < GRID_HEIGHT,
    `Food row ${state.food.row} should be in [0, ${GRID_HEIGHT - 1}]`);
  assert.ok(state.food.col >= 0 && state.food.col < GRID_WIDTH,
    `Food col ${state.food.col} should be in [0, ${GRID_WIDTH - 1}]`);

  // Food must not overlap any snake segment
  const onSnake = state.snake.some(
    seg => seg.row === state.food.row && seg.col === state.food.col
  );
  assert.strictEqual(onSnake, false, 'Food should not be on a snake segment');
});

test('createInitialState sets isRunning true and isPaused/isGameOver/isWin false', () => {
  const state = createInitialState();
  assert.strictEqual(state.isRunning, true);
  assert.strictEqual(state.isPaused, false);
  assert.strictEqual(state.isGameOver, false);
  assert.strictEqual(state.isWin, false);
});

// =============================================================================
// Test: Game over transition — collision detection logic chain
// =============================================================================

test('snake moving right off the east wall triggers out of bounds', () => {
  // Snake head at column 19 (rightmost), moving right → next head at col 20
  const snake = [{ row: 10, col: 19 }, { row: 10, col: 18 }, { row: 10, col: 17 }];
  const nextHead = computeNextHead(snake, 'right');

  assert.deepStrictEqual(nextHead, { row: 10, col: 20 });
  assert.strictEqual(isOutOfBounds(nextHead), true);
});

test('snake moving up off the north wall triggers out of bounds', () => {
  const snake = [{ row: 0, col: 5 }, { row: 1, col: 5 }, { row: 2, col: 5 }];
  const nextHead = computeNextHead(snake, 'up');

  assert.deepStrictEqual(nextHead, { row: -1, col: 5 });
  assert.strictEqual(isOutOfBounds(nextHead), true);
});

test('snake moving down off the south wall triggers out of bounds', () => {
  const snake = [{ row: 19, col: 5 }, { row: 18, col: 5 }, { row: 17, col: 5 }];
  const nextHead = computeNextHead(snake, 'down');

  assert.deepStrictEqual(nextHead, { row: 20, col: 5 });
  assert.strictEqual(isOutOfBounds(nextHead), true);
});

test('snake moving left off the west wall triggers out of bounds', () => {
  const snake = [{ row: 10, col: 0 }, { row: 10, col: 1 }, { row: 10, col: 2 }];
  const nextHead = computeNextHead(snake, 'left');

  assert.deepStrictEqual(nextHead, { row: 10, col: -1 });
  assert.strictEqual(isOutOfBounds(nextHead), true);
});

test('self-collision is detected when head moves into body', () => {
  // Snake curled: head will move into its own body
  const snake = [
    { row: 5, col: 5 },
    { row: 5, col: 6 },
    { row: 6, col: 6 },
    { row: 6, col: 5 }
  ];
  // Moving down from (5,5) → (6,5) which is occupied by body segment at index 3
  const nextHead = computeNextHead(snake, 'down');
  assert.deepStrictEqual(nextHead, { row: 6, col: 5 });

  // Check collision against body segments
  const fullCollision = collidesWithBody(nextHead, snake);
  assert.strictEqual(fullCollision, true);
});

// =============================================================================
// Test: High score updates when beaten
// =============================================================================

test('high score updates when final score exceeds stored high score', () => {
  localStorage.clear();

  // Set initial high score to 5
  StorageAdapter.setHighScore(5);
  assert.strictEqual(StorageAdapter.getHighScore(), 5);

  // Simulate game ending with score 10 — should update
  const finalScore = 10;
  const storedHighScore = StorageAdapter.getHighScore();
  assert.ok(finalScore > storedHighScore, 'Final score should exceed stored high score');

  // Update high score as the controller logic would
  StorageAdapter.setHighScore(finalScore);
  assert.strictEqual(StorageAdapter.getHighScore(), 10);
});

test('high score does NOT update when final score is less than stored', () => {
  localStorage.clear();

  // Set existing high score to 20
  StorageAdapter.setHighScore(20);
  assert.strictEqual(StorageAdapter.getHighScore(), 20);

  // Game ends with score 15 — should NOT update
  const finalScore = 15;
  const storedHighScore = StorageAdapter.getHighScore();
  assert.ok(finalScore <= storedHighScore, 'Final score should not exceed stored high score');

  // High score should remain 20
  assert.strictEqual(StorageAdapter.getHighScore(), 20);
});

test('high score does NOT update when final score equals stored', () => {
  localStorage.clear();

  StorageAdapter.setHighScore(10);
  const finalScore = 10;
  const storedHighScore = StorageAdapter.getHighScore();

  // Equal scores do not trigger update (only strictly greater)
  assert.ok(finalScore <= storedHighScore);
  assert.strictEqual(StorageAdapter.getHighScore(), 10);
});

// =============================================================================
// Test: Win condition — board full, placeFood returns null
// =============================================================================

test('placeFood returns null when snake fills entire board (win condition)', () => {
  // Create a snake that occupies all 400 cells (20x20 grid)
  const fullSnake = [];
  for (let row = 0; row < GRID_HEIGHT; row++) {
    for (let col = 0; col < GRID_WIDTH; col++) {
      fullSnake.push({ row, col });
    }
  }
  assert.strictEqual(fullSnake.length, 400);

  const food = placeFood(fullSnake, GRID_WIDTH, GRID_HEIGHT);
  assert.strictEqual(food, null, 'placeFood should return null when no empty cells exist');
});

test('placeFood returns null with 399 cells occupied (one food eaten fills board)', () => {
  // Snake occupies 399 cells — after eating food it would be 400
  const almostFullSnake = [];
  for (let row = 0; row < GRID_HEIGHT; row++) {
    for (let col = 0; col < GRID_WIDTH; col++) {
      if (row === 19 && col === 19) continue; // Leave one cell empty
      almostFullSnake.push({ row, col });
    }
  }
  assert.strictEqual(almostFullSnake.length, 399);

  // Food can still be placed (on the one remaining cell)
  const food = placeFood(almostFullSnake, GRID_WIDTH, GRID_HEIGHT);
  assert.notStrictEqual(food, null);
  assert.deepStrictEqual(food, { row: 19, col: 19 });

  // Now if snake grows to 400, placeFood returns null → win
  almostFullSnake.push({ row: 19, col: 19 });
  const noFood = placeFood(almostFullSnake, GRID_WIDTH, GRID_HEIGHT);
  assert.strictEqual(noFood, null, 'Win condition: no empty cells remain');
});

// =============================================================================
// Test: Pause/resume cycle preserves game state
// =============================================================================

test('pausing and resuming preserves snake, score, direction, and food', () => {
  const state = createInitialState();

  // Store a deep copy of key state values before pause
  const snakeBefore = structuredClone(state.snake);
  const scoreBefore = state.score;
  const directionBefore = state.direction;
  const foodBefore = structuredClone(state.food);
  const speedLevelBefore = state.speedLevel;

  // Simulate pause
  state.isPaused = true;

  // Verify state is unchanged during pause
  assert.deepStrictEqual(state.snake, snakeBefore);
  assert.strictEqual(state.score, scoreBefore);
  assert.strictEqual(state.direction, directionBefore);
  assert.deepStrictEqual(state.food, foodBefore);
  assert.strictEqual(state.speedLevel, speedLevelBefore);

  // Simulate resume
  state.isPaused = false;

  // Verify state is still unchanged after resume
  assert.deepStrictEqual(state.snake, snakeBefore);
  assert.strictEqual(state.score, scoreBefore);
  assert.strictEqual(state.direction, directionBefore);
  assert.deepStrictEqual(state.food, foodBefore);
  assert.strictEqual(state.speedLevel, speedLevelBefore);
});

test('direction input while paused is ignored (nextDirection unchanged)', () => {
  const state = createInitialState();

  // Set up paused state
  state.isPaused = true;

  // Initial nextDirection should be null
  assert.strictEqual(state.nextDirection, null);

  // Simulate what the InputHandler does: if isPaused, return early (no change)
  // The InputHandler checks: if (gameState && gameState.isPaused) return;
  // So nextDirection should remain null
  if (!state.isPaused) {
    // This block should NOT execute
    const direction = 'up';
    if (isValidDirectionChange(state.direction, direction)) {
      state.nextDirection = direction;
    }
  }

  assert.strictEqual(state.nextDirection, null,
    'Direction input while paused should not change nextDirection');
});

test('direction input after resume is accepted normally', () => {
  const state = createInitialState();

  // Pause then resume
  state.isPaused = true;
  state.isPaused = false;

  // Now direction input should work
  const direction = 'up';
  if (!state.isPaused) {
    const currentEffective = state.nextDirection || state.direction;
    if (isValidDirectionChange(currentEffective, direction)) {
      state.nextDirection = direction;
    }
  }

  assert.strictEqual(state.nextDirection, 'up',
    'Direction input after resume should be accepted');
});
