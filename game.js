// Snake Game - Main JavaScript File
// This file contains all game logic, controller, and rendering code.

'use strict';

// =============================================================================
// CONSTANTS
// =============================================================================

const GRID_WIDTH = 20;
const GRID_HEIGHT = 20;

const DIRECTION_VECTORS = {
  up: { row: -1, col: 0 },
  down: { row: 1, col: 0 },
  left: { row: 0, col: -1 },
  right: { row: 0, col: 1 }
};

// =============================================================================
// PURE GAME LOGIC FUNCTIONS
// =============================================================================

/**
 * Creates the initial game state for a new game.
 * Snake starts at row 10, cols 10/9/8, facing right.
 * @returns {GameState}
 */
function createInitialState() {
  const snake = [
    { row: 10, col: 10 },
    { row: 10, col: 9 },
    { row: 10, col: 8 }
  ];
  return {
    snake: snake,
    direction: 'right',
    nextDirection: null,
    food: placeFood(snake, GRID_WIDTH, GRID_HEIGHT),
    score: 0,
    speedLevel: 1,
    isRunning: true,
    isPaused: false,
    isGameOver: false,
    isWin: false
  };
}

/**
 * Computes the next head position given the current snake and direction.
 * @param {Position[]} snake - Array of positions, index 0 is head
 * @param {Direction} direction - Current movement direction
 * @returns {Position} The new head position
 */
function computeNextHead(snake, direction) {
  const head = snake[0];
  const vector = DIRECTION_VECTORS[direction];
  return {
    row: head.row + vector.row,
    col: head.col + vector.col
  };
}

/**
 * Checks if a position is outside the 20x20 grid.
 * @param {Position} position
 * @returns {boolean} True if out of bounds
 */
function isOutOfBounds(position) {
  return position.row < 0 || position.row > 19 || position.col < 0 || position.col > 19;
}

/**
 * Checks if a position collides with any segment in the given list.
 * @param {Position} position
 * @param {Position[]} segments
 * @returns {boolean} True if position matches any segment
 */
function collidesWithBody(position, segments) {
  return segments.some(function(segment) {
    return segment.row === position.row && segment.col === position.col;
  });
}

/**
 * Checks if a position matches the food position.
 * @param {Position} position
 * @param {Position} food
 * @returns {boolean} True if position is the food cell
 */
function isFood(position, food) {
  return position.row === food.row && position.col === food.col;
}

/**
 * Grows the snake by appending a new tail segment (the previous tail position).
 * @param {Position[]} snake - Current snake segments
 * @param {Position} previousTail - The position the tail just vacated
 * @returns {Position[]} New snake array with appended tail
 */
function growSnake(snake, previousTail) {
  return snake.concat([previousTail]);
}

/**
 * Moves the snake forward: prepends the new head and drops the tail.
 * @param {Position[]} snake - Current snake segments
 * @param {Position} newHead - The computed next head position
 * @returns {Position[]} New snake array after moving
 */
function moveSnake(snake, newHead) {
  return [newHead].concat(snake.slice(0, snake.length - 1));
}

/**
 * Places food at a random empty cell not occupied by the snake.
 * @param {Position[]} snake - Current snake segments
 * @param {number} gridWidth - Width of the grid
 * @param {number} gridHeight - Height of the grid
 * @returns {Position} Random empty cell position
 */
function placeFood(snake, gridWidth, gridHeight) {
  var emptyCells = [];
  for (var row = 0; row < gridHeight; row++) {
    for (var col = 0; col < gridWidth; col++) {
      var occupied = false;
      for (var i = 0; i < snake.length; i++) {
        if (snake[i].row === row && snake[i].col === col) {
          occupied = true;
          break;
        }
      }
      if (!occupied) {
        emptyCells.push({ row: row, col: col });
      }
    }
  }
  if (emptyCells.length === 0) {
    return null;
  }
  var index = Math.floor(Math.random() * emptyCells.length);
  return emptyCells[index];
}

/**
 * Calculates speed level from score.
 * Formula: min(floor(score / 5) + 1, 10)
 * @param {number} score
 * @returns {number} Speed level (1-10)
 */
function calculateSpeedLevel(score) {
  return Math.min(Math.floor(score / 5) + 1, 10);
}

/**
 * Calculates tick interval from speed level.
 * Formula: 200 - (level - 1) * 15
 * @param {number} speedLevel
 * @returns {number} Tick interval in milliseconds
 */
function calculateTickInterval(speedLevel) {
  return 200 - (speedLevel - 1) * 15;
}

/**
 * Determines if a direction change is valid (not the opposite direction).
 * @param {Direction} current - Current direction
 * @param {Direction} next - Requested next direction
 * @returns {boolean} True if the direction change is valid
 */
function isValidDirectionChange(current, next) {
  return next !== oppositeDirection(current);
}

/**
 * Returns the opposite direction.
 * @param {Direction} direction
 * @returns {Direction} The opposite direction
 */
function oppositeDirection(direction) {
  switch (direction) {
    case 'up': return 'down';
    case 'down': return 'up';
    case 'left': return 'right';
    case 'right': return 'left';
    default: return direction;
  }
}

/**
 * Minimum swipe distance (in CSS pixels) for a touch gesture to count as a
 * direction change. Shorter movements are treated as taps and ignored.
 */
const SWIPE_MIN_DISTANCE = 30;

/**
 * Converts a swipe gesture (finger displacement) into a game direction.
 * The dominant axis wins; gestures shorter than minDistance return null.
 * Screen coordinates grow downwards, so a positive dy means 'down'.
 * @param {number} dx - Horizontal displacement (end.x - start.x)
 * @param {number} dy - Vertical displacement (end.y - start.y)
 * @param {number} [minDistance=SWIPE_MIN_DISTANCE] - Minimum distance on the dominant axis
 * @returns {Direction|null} The swipe direction, or null if too short
 */
function swipeToDirection(dx, dy, minDistance = SWIPE_MIN_DISTANCE) {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  if (Math.max(absX, absY) < minDistance) return null;
  if (absX > absY) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

// =============================================================================
// CONTROLLER LAYER - STORAGE ADAPTER
// =============================================================================

const STORAGE_KEY = 'snakeHighScore';

/**
 * Storage Adapter - wraps localStorage access with error handling.
 * Returns sensible defaults when localStorage is unavailable or contains invalid data.
 */
const StorageAdapter = {
  /**
   * Reads the high score from localStorage.
   * Returns 0 if: no value stored, value is not a valid non-negative integer,
   * or localStorage is unavailable.
   * @returns {number} The stored high score or 0
   */
  getHighScore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw === null || raw === undefined) {
        return 0;
      }
      const parsed = Number(raw);
      if (Number.isNaN(parsed) || parsed < 0 || !Number.isInteger(parsed)) {
        return 0;
      }
      return parsed;
    } catch (e) {
      return 0;
    }
  },

  /**
   * Persists the high score to localStorage.
   * Silently fails if localStorage is unavailable or quota is exceeded.
   * @param {number} score - The score to persist
   */
  setHighScore(score) {
    try {
      localStorage.setItem(STORAGE_KEY, score.toString());
    } catch (e) {
      // Silently fail on any error (quota exceeded, localStorage unavailable, etc.)
    }
  }
};

// =============================================================================
// MODULE EXPORTS (for Node.js testing)
// =============================================================================

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    GRID_WIDTH: GRID_WIDTH,
    GRID_HEIGHT: GRID_HEIGHT,
    DIRECTION_VECTORS: DIRECTION_VECTORS,
    createInitialState: createInitialState,
    computeNextHead: computeNextHead,
    isOutOfBounds: isOutOfBounds,
    collidesWithBody: collidesWithBody,
    isFood: isFood,
    growSnake: growSnake,
    moveSnake: moveSnake,
    placeFood: placeFood,
    calculateSpeedLevel: calculateSpeedLevel,
    calculateTickInterval: calculateTickInterval,
    isValidDirectionChange: isValidDirectionChange,
    oppositeDirection: oppositeDirection,
    swipeToDirection: swipeToDirection,
    SWIPE_MIN_DISTANCE: SWIPE_MIN_DISTANCE,
    StorageAdapter: StorageAdapter,
    STORAGE_KEY: STORAGE_KEY,
    // InputHandler helpers exported for testing
    _KEY_DIRECTION_MAP: {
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
    }
  };
}

// =============================================================================
// CONTROLLER LAYER (browser-only)
// =============================================================================

if (typeof window !== 'undefined') {

// =============================================================================
// SCREEN MANAGER
// =============================================================================

/**
 * Manages visibility of game screens using CSS opacity transitions.
 * Ensures only one screen is visible at a time.
 */
const ScreenManager = {
  /**
   * Shows the target screen with fade-in transition.
   * @param {string} screenId - The ID of the screen element to show
   */
  show(screenId) {
    const screen = document.getElementById(screenId);
    if (screen) {
      screen.classList.add('active');
    }
  },

  /**
   * Hides the target screen with fade-out transition.
   * @param {string} screenId - The ID of the screen element to hide
   */
  hide(screenId) {
    const screen = document.getElementById(screenId);
    if (screen) {
      screen.classList.remove('active');
    }
  },

  /**
   * Performs an atomic screen transition: hides the 'from' screen and shows the 'to' screen.
   * Uses CSS opacity transitions (300ms defined in style.css) for smooth screen changes.
   * @param {string} from - The ID of the screen to hide
   * @param {string} to - The ID of the screen to show
   */
  transition(from, to) {
    this.hide(from);
    this.show(to);
  }
};

// =============================================================================
// INPUT HANDLER
// =============================================================================

/**
 * Key-to-direction mapping (case-insensitive for WASD).
 * Maps keyboard event key values to game directions.
 */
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

/**
 * Set of arrow key names used to prevent default scrolling behavior.
 */
const ARROW_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

/**
 * InputHandler - captures keyboard and touch events and translates them into game actions.
 * Manages key-to-direction mapping, input buffering, repeat filtering,
 * context-dependent key routing (start/restart, pause, direction), swipe
 * gestures on the game screen and the on-screen D-pad for touch devices.
 */
const InputHandler = {
  /** @type {object|null} Reference to the game controller */
  _controller: null,

  /** @type {function|null} Bound keydown handler for cleanup */
  _boundHandler: null,

  /** @type {{x: number, y: number}|null} Start point of the current swipe */
  _touchStart: null,

  /** @type {Array<{target: EventTarget, type: string, handler: function, options: object}>} Touch listeners for cleanup */
  _touchListeners: [],

  /**
   * Attaches keydown listener to document.
   * @param {object} gameController - The game controller providing state and actions:
   *   - getActiveScreen() → 'start-screen' | 'game-screen' | 'game-over-screen'
   *   - getGameState() → GameState object
   *   - startGame() - starts a new game from start screen
   *   - playAgain() - starts a new game from game over screen
   *   - togglePause() - toggles pause state
   *   - changeDirection(direction) - buffers a direction change
   */
  init(gameController) {
    this._controller = gameController;
    this._boundHandler = this.handleKeyDown.bind(this);
    document.addEventListener('keydown', this._boundHandler);
    this._initTouch();
  },

  /**
   * Removes the keydown and touch listeners.
   */
  destroy() {
    if (this._boundHandler) {
      document.removeEventListener('keydown', this._boundHandler);
      this._boundHandler = null;
    }
    this._touchListeners.forEach(function(l) {
      l.target.removeEventListener(l.type, l.handler, l.options);
    });
    this._touchListeners = [];
    this._touchStart = null;
    this._controller = null;
  },

  /**
   * Registers a listener and remembers it so destroy() can remove it.
   * @private
   */
  _listen(target, type, handler, options) {
    if (!target) return;
    const bound = handler.bind(this);
    target.addEventListener(type, bound, options);
    this._touchListeners.push({ target: target, type: type, handler: bound, options: options });
  },

  /**
   * Sets up touch input: swipe gestures anywhere on the game screen,
   * the on-screen D-pad buttons and the pause button.
   * @private
   */
  _initTouch() {
    const gameScreen = document.getElementById('game-screen');

    // Swipe gestures
    this._listen(gameScreen, 'touchstart', function(event) {
      // Taps on buttons (D-pad, pause, resume) are handled by the buttons themselves
      if (event.touches.length !== 1 || event.target.closest('button')) {
        this._touchStart = null;
        return;
      }
      const touch = event.touches[0];
      this._touchStart = { x: touch.clientX, y: touch.clientY };
    }, { passive: true });

    // Block page scrolling / pull-to-refresh while swiping on the game screen
    this._listen(gameScreen, 'touchmove', function(event) {
      if (this._touchStart && event.cancelable) {
        event.preventDefault();
      }
    }, { passive: false });

    this._listen(gameScreen, 'touchend', function(event) {
      if (!this._touchStart) return;
      const touch = event.changedTouches[0];
      const direction = swipeToDirection(
        touch.clientX - this._touchStart.x,
        touch.clientY - this._touchStart.y
      );
      this._touchStart = null;
      if (direction) {
        this.applyDirection(direction);
      }
    }, { passive: true });

    this._listen(gameScreen, 'touchcancel', function() {
      this._touchStart = null;
    }, { passive: true });

    // On-screen D-pad: react on pointerdown for an immediate response
    // (click would only fire after the finger is lifted)
    const dpadButtons = document.querySelectorAll('#touch-controls [data-direction]');
    for (let i = 0; i < dpadButtons.length; i++) {
      this._listen(dpadButtons[i], 'pointerdown', function(event) {
        if (event.button !== 0) return;
        event.preventDefault();
        this.applyDirection(event.currentTarget.dataset.direction);
      });
    }

    this._listen(document.getElementById('pause-button'), 'click', function() {
      if (this._controller && this._controller.getActiveScreen() === 'game-screen') {
        this._controller.togglePause();
      }
    });
  },

  /**
   * Buffers a direction change coming from any input source (keyboard, swipe, D-pad).
   * Ignored outside the game screen and while paused. Validates against the last
   * accepted direction in this tick (nextDirection) to prevent 180-degree reversals.
   * @param {Direction} direction
   */
  applyDirection(direction) {
    if (!this._controller) return;
    if (this._controller.getActiveScreen() !== 'game-screen') return;

    const gameState = this._controller.getGameState();

    // Ignore direction input when there is no running game or it is paused
    if (!gameState || gameState.isPaused) return;

    // The effective current direction is nextDirection (if set) or direction
    const currentEffective = gameState.nextDirection || gameState.direction;
    if (isValidDirectionChange(currentEffective, direction)) {
      gameState.nextDirection = direction;
    }
  },

  /**
   * Routes keydown events to appropriate game actions.
   * Filters repeated keydown events, prevents default for arrow keys on Game Screen,
   * and dispatches to direction change, pause toggle, or start/restart based on context.
   * @param {KeyboardEvent} event
   */
  handleKeyDown(event) {
    if (!this._controller) return;

    // Filter repeated keydown events (key held down)
    if (event.repeat) return;

    const key = event.key;
    const activeScreen = this._controller.getActiveScreen();

    // Prevent default scrolling for arrow keys when Game Screen is active
    if (activeScreen === 'game-screen' && ARROW_KEYS.has(key)) {
      event.preventDefault();
    }

    // Handle Enter key for start/restart context
    if (key === 'Enter') {
      if (activeScreen === 'start-screen') {
        this._controller.startGame();
      } else if (activeScreen === 'game-over-screen') {
        this._controller.playAgain();
      }
      return;
    }

    // Handle Escape/P for pause toggle (only on game screen)
    if (key === 'Escape' || key === 'p' || key === 'P') {
      if (activeScreen === 'game-screen') {
        this._controller.togglePause();
      }
      return;
    }

    // Handle direction keys (only on game screen, not paused)
    const direction = KEY_DIRECTION_MAP[key];
    if (direction) {
      this.applyDirection(direction);
    }
  }
};

// =============================================================================
// GAME LOOP
// =============================================================================

/**
 * GameLoop - controls tick timing using setTimeout for dynamic interval adjustment.
 * Each tick schedules the next, avoiding drift accumulation and allowing interval
 * changes between ticks (e.g., when speed level increases).
 */
const GameLoop = {
  /** @type {function|null} The tick function to execute each interval */
  _tickFn: null,

  /** @type {number} Current interval in milliseconds */
  _interval: 200,

  /** @type {number|null} The setTimeout handle for the next scheduled tick */
  _timerId: null,

  /** @type {boolean} Whether the loop is currently running */
  _running: false,

  /**
   * Begins the game loop with a given tick function and interval.
   * @param {function} tickFn - The function to call on each tick
   * @param {number} interval - The initial interval in milliseconds between ticks
   */
  start(tickFn, interval) {
    this._tickFn = tickFn;
    this._interval = interval;
    this._running = true;
    this._schedule();
  },

  /**
   * Stops the game loop. Clears any pending timeout and sets running flag to false.
   */
  stop() {
    this._running = false;
    if (this._timerId !== null) {
      clearTimeout(this._timerId);
      this._timerId = null;
    }
  },

  /**
   * Updates the tick interval. Takes effect on the next tick scheduling.
   * @param {number} interval - The new interval in milliseconds
   */
  updateInterval(interval) {
    this._interval = interval;
  },

  /**
   * Schedules the next tick using setTimeout.
   * After the tick function executes, schedules another if still running.
   * @private
   */
  _schedule() {
    if (!this._running) return;
    this._timerId = setTimeout(() => {
      if (!this._running) return;
      this._tickFn();
      this._schedule();
    }, this._interval);
  }
};

// =============================================================================
// RENDERER
// =============================================================================

/**
 * Renderer - updates the DOM to reflect current game state.
 * Uses a flat array of cell div elements for O(1) access by position.
 */
const Renderer = {
  /** @type {HTMLElement[]} Flat array of 400 cell divs (row * 20 + col) */
  _cells: [],

  /**
   * Sets up the 20×20 grid of cell divs inside the board element.
   * Creates 400 divs with alternating 'cell-light' / 'cell-dark' classes
   * for a checkerboard pattern.
   * @param {HTMLElement} boardElement - The #game-board container element
   */
  init(boardElement) {
    boardElement.innerHTML = '';
    this._cells = [];

    for (let row = 0; row < GRID_HEIGHT; row++) {
      for (let col = 0; col < GRID_WIDTH; col++) {
        const cell = document.createElement('div');
        cell.classList.add('cell');
        // Alternating checkerboard pattern
        if ((row + col) % 2 === 0) {
          cell.classList.add('cell-light');
        } else {
          cell.classList.add('cell-dark');
        }
        this._cells.push(cell);
        boardElement.appendChild(cell);
      }
    }
  },

  /**
   * Updates cell CSS classes based on the current game state.
   * Clears all game-related classes first, then applies snake and food classes.
   * @param {GameState} gameState - The current game state object
   */
  render(gameState) {
    // Clear all game-related classes from all cells
    for (let i = 0; i < this._cells.length; i++) {
      this._cells[i].classList.remove('snake-head', 'snake-body', 'food');
    }

    // Set snake head class
    const head = gameState.snake[0];
    const headIndex = head.row * GRID_WIDTH + head.col;
    this._cells[headIndex].classList.add('snake-head');

    // Set snake body classes
    for (let i = 1; i < gameState.snake.length; i++) {
      const segment = gameState.snake[i];
      const segIndex = segment.row * GRID_WIDTH + segment.col;
      this._cells[segIndex].classList.add('snake-body');
    }

    // Set food class
    if (gameState.food) {
      const foodIndex = gameState.food.row * GRID_WIDTH + gameState.food.col;
      this._cells[foodIndex].classList.add('food');
    }
  },

  /**
   * Updates the HUD elements with current score, speed level, and high score.
   * @param {number} score - Current game score
   * @param {number} speedLevel - Current speed level (1-10)
   * @param {number} highScore - Current high score
   */
  updateScore(score, speedLevel, highScore) {
    document.getElementById('hud-score').textContent = score;
    document.getElementById('hud-speed').textContent = speedLevel;
    document.getElementById('hud-high-score').textContent = highScore;
  },

  /**
   * Shows the pause overlay by removing the 'hidden' class.
   */
  showPauseOverlay() {
    document.getElementById('pause-overlay').classList.remove('hidden');
  },

  /**
   * Hides the pause overlay by adding the 'hidden' class.
   */
  hidePauseOverlay() {
    document.getElementById('pause-overlay').classList.add('hidden');
  }
};

// =============================================================================
// MAIN GAME CONTROLLER
// =============================================================================

/** @type {GameState|null} Current game state */
let gameState = null;

/** @type {string} Currently active screen ID */
let activeScreen = 'start-screen';

/** @type {number} Current high score loaded from storage */
let highScore = 0;

/**
 * Starts a new game. Creates fresh state, transitions to game screen,
 * initializes renderer, and starts the game loop.
 */
function startGame() {
  gameState = createInitialState();
  const previousScreen = activeScreen;
  activeScreen = 'game-screen';
  ScreenManager.transition(previousScreen, 'game-screen');
  Renderer.init(document.getElementById('game-board'));
  Renderer.render(gameState);
  Renderer.updateScore(gameState.score, gameState.speedLevel, highScore);
  Renderer.hidePauseOverlay();
  GameLoop.start(tick, calculateTickInterval(gameState.speedLevel));
}

/**
 * The main tick function called by GameLoop on each interval.
 * Advances the game state by one step: applies direction, moves snake,
 * checks collisions and food, updates rendering.
 */
function tick() {
  if (!gameState || !gameState.isRunning) return;

  // Apply buffered direction
  gameState.direction = gameState.nextDirection || gameState.direction;
  gameState.nextDirection = null;

  // Compute next head position
  const newHead = computeNextHead(gameState.snake, gameState.direction);

  // Check wall collision
  if (isOutOfBounds(newHead)) {
    gameOver(false);
    return;
  }

  // Check self-collision: check against all segments except tail (which will vacate)
  const bodyToCheck = gameState.snake.slice(0, -1);
  if (collidesWithBody(newHead, bodyToCheck)) {
    gameOver(false);
    return;
  }

  // Check if eating food
  if (isFood(newHead, gameState.food)) {
    // Grow snake: move head forward and keep tail
    const previousTail = gameState.snake[gameState.snake.length - 1];
    gameState.snake = moveSnake(gameState.snake, newHead);
    gameState.snake = growSnake(gameState.snake, previousTail);

    // Increment score
    gameState.score += 1;

    // Update speed level
    const newSpeedLevel = calculateSpeedLevel(gameState.score);
    if (newSpeedLevel !== gameState.speedLevel) {
      gameState.speedLevel = newSpeedLevel;
      GameLoop.updateInterval(calculateTickInterval(gameState.speedLevel));
    }

    // Place new food
    const newFood = placeFood(gameState.snake, GRID_WIDTH, GRID_HEIGHT);
    if (newFood === null) {
      // Board is full - win condition
      gameState.food = null;
      Renderer.render(gameState);
      Renderer.updateScore(gameState.score, gameState.speedLevel, highScore);
      gameOver(true);
      return;
    }
    gameState.food = newFood;

    // Update high score in real-time if current score surpasses it
    if (gameState.score > highScore) {
      highScore = gameState.score;
    }
  } else {
    // Move snake forward (drop tail)
    gameState.snake = moveSnake(gameState.snake, newHead);
  }

  // Render updated state
  Renderer.render(gameState);
  Renderer.updateScore(gameState.score, gameState.speedLevel, highScore);
}

/**
 * Ends the game: stops loop, updates high score, transitions to game over screen.
 * @param {boolean} isWin - Whether the game ended in a win
 */
function gameOver(isWin) {
  GameLoop.stop();
  gameState.isRunning = false;
  gameState.isGameOver = true;
  gameState.isWin = isWin;

  // Update high score if beaten
  if (gameState.score > highScore) {
    highScore = gameState.score;
    StorageAdapter.setHighScore(highScore);
  }

  // Set game over screen text
  const titleEl = document.getElementById('game-over-title');
  titleEl.textContent = isWin ? 'You Win!' : 'Game Over';

  // Set final score
  document.getElementById('final-score').textContent = gameState.score;

  // Show/hide new high score indicator
  const indicator = document.getElementById('new-high-score-indicator');
  if (gameState.score > 0 && gameState.score >= highScore) {
    indicator.classList.remove('hidden');
  } else {
    indicator.classList.add('hidden');
  }

  // Transition to game over screen
  activeScreen = 'game-over-screen';
  ScreenManager.transition('game-screen', 'game-over-screen');
}

/**
 * Toggles pause state: stops/starts the game loop and shows/hides the overlay.
 */
function togglePause() {
  if (!gameState || !gameState.isRunning || gameState.isGameOver) return;

  if (!gameState.isPaused) {
    // Pause
    gameState.isPaused = true;
    GameLoop.stop();
    Renderer.showPauseOverlay();
  } else {
    // Resume
    gameState.isPaused = false;
    Renderer.hidePauseOverlay();
    GameLoop.start(tick, calculateTickInterval(gameState.speedLevel));
  }
}

// =============================================================================
// AUTO-PAUSE ON WINDOW BLUR
// =============================================================================

/**
 * Automatically pauses the game when the browser window loses focus.
 * Requirement 12.4: WHEN the Game_App loses browser focus, auto-pause the game.
 */
window.addEventListener('blur', function() {
  if (gameState && gameState.isRunning && !gameState.isPaused && !gameState.isGameOver) {
    gameState.isPaused = true;
    GameLoop.stop();
    Renderer.showPauseOverlay();
  }
});

// =============================================================================
// INITIALIZATION
// =============================================================================

/**
 * Wires all components together on load: loads high score, sets up event
 * listeners, initializes InputHandler, and shows the start screen.
 */
function initGame() {
  // Load high score from storage
  highScore = StorageAdapter.getHighScore();

  // Display high score on start screen
  document.getElementById('start-high-score').textContent = highScore;

  // Initialize InputHandler with controller interface
  InputHandler.init({
    getActiveScreen: function() { return activeScreen; },
    getGameState: function() { return gameState; },
    startGame: function() { startGame(); },
    playAgain: function() { startGame(); },
    togglePause: function() { togglePause(); }
  });

  // Button event listeners
  document.getElementById('start-button').addEventListener('click', function() {
    startGame();
  });

  document.getElementById('play-again-button').addEventListener('click', function() {
    startGame();
  });

  document.getElementById('main-menu-button').addEventListener('click', function() {
    activeScreen = 'start-screen';
    ScreenManager.transition('game-over-screen', 'start-screen');
    // Update high score display on start screen
    document.getElementById('start-high-score').textContent = highScore;
  });

  document.getElementById('resume-button').addEventListener('click', function() {
    togglePause();
  });

  // Show start screen
  ScreenManager.show('start-screen');
}

// Auto-execute on DOMContentLoaded or immediately if DOM is already loaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initGame);
} else {
  initGame();
}

} // end browser-only block
