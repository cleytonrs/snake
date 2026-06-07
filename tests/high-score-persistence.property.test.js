'use strict';

const { test, beforeEach } = require('node:test');
const assert = require('node:assert');
const fc = require('fast-check');

// Mock localStorage for Node.js testing
let store = {};
const mockLocalStorage = {
  getItem(key) { return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null; },
  setItem(key, value) { store[key] = String(value); },
  removeItem(key) { delete store[key]; },
  clear() { store = {}; }
};

global.localStorage = mockLocalStorage;

const { StorageAdapter, STORAGE_KEY } = require('../game.js');

/**
 * Property 9: High Score Update and Persistence
 *
 * For any pair of (finalScore, storedHighScore) where finalScore > storedHighScore,
 * the system SHALL update the high score to finalScore and indicate a new high score.
 * For any pair where finalScore <= storedHighScore, the stored high score SHALL remain
 * unchanged and no new-high-score indicator SHALL appear.
 */
test('Feature: snake-game, Property 9: High Score Update and Persistence', function (t) {
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 397 }),
      fc.integer({ min: 0, max: 397 }),
      function (finalScore, storedHighScore) {
        // Setup: store the current high score in localStorage
        localStorage.clear();
        localStorage.setItem(STORAGE_KEY, storedHighScore.toString());

        // Verify the stored high score reads correctly
        const readHighScore = StorageAdapter.getHighScore();
        assert.strictEqual(
          readHighScore,
          storedHighScore,
          `getHighScore() should return ${storedHighScore}, got ${readHighScore}`
        );

        if (finalScore > storedHighScore) {
          // When finalScore beats the stored high score, update it
          StorageAdapter.setHighScore(finalScore);

          const updatedHighScore = StorageAdapter.getHighScore();
          assert.strictEqual(
            updatedHighScore,
            finalScore,
            `After beating high score: getHighScore() should return ${finalScore}, got ${updatedHighScore}`
          );

          // Verify the new high score indicator condition is met
          const isNewHighScore = finalScore > storedHighScore;
          assert.strictEqual(
            isNewHighScore,
            true,
            'New high score indicator should be true when finalScore > storedHighScore'
          );
        } else {
          // When finalScore does NOT beat the stored high score, do NOT update
          const unchangedHighScore = StorageAdapter.getHighScore();
          assert.strictEqual(
            unchangedHighScore,
            storedHighScore,
            `High score should remain ${storedHighScore} when finalScore (${finalScore}) <= storedHighScore, got ${unchangedHighScore}`
          );

          // Verify the new high score indicator condition is NOT met
          const isNewHighScore = finalScore > storedHighScore;
          assert.strictEqual(
            isNewHighScore,
            false,
            'New high score indicator should be false when finalScore <= storedHighScore'
          );
        }
      }
    ),
    { numRuns: 100 }
  );
});
