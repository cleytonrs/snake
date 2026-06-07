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
 * Property 10: High Score Parsing
 *
 * For any string value stored in localStorage under the high score key:
 * if the string represents a valid non-negative integer, the parsed high score
 * SHALL equal that integer; otherwise (including null, undefined, negative numbers,
 * floats, non-numeric strings, or empty string), the parsed high score SHALL default to 0.
 */

test('Feature: snake-game, Property 10: High Score Parsing - valid non-negative integers parse correctly', function (t) {
  fc.assert(
    fc.property(
      fc.nat({ max: 1000000 }),
      function (value) {
        localStorage.clear();
        localStorage.setItem(STORAGE_KEY, String(value));

        const result = StorageAdapter.getHighScore();

        assert.strictEqual(
          result,
          value,
          `getHighScore() should return ${value} for stored string "${String(value)}", got ${result}`
        );
      }
    ),
    { numRuns: 100 }
  );
});

test('Feature: snake-game, Property 10: High Score Parsing - non-numeric strings default to 0', function (t) {
  fc.assert(
    fc.property(
      fc.string().filter(function (s) {
        // Filter out strings that happen to be valid non-negative integers
        const n = Number(s);
        return Number.isNaN(n) || n < 0 || !Number.isInteger(n);
      }),
      function (value) {
        localStorage.clear();
        localStorage.setItem(STORAGE_KEY, value);

        const result = StorageAdapter.getHighScore();

        assert.strictEqual(
          result,
          0,
          `getHighScore() should return 0 for invalid stored string "${value}", got ${result}`
        );
      }
    ),
    { numRuns: 100 }
  );
});

test('Feature: snake-game, Property 10: High Score Parsing - negative numbers default to 0', function (t) {
  fc.assert(
    fc.property(
      fc.integer({ min: -1000000, max: -1 }),
      function (value) {
        localStorage.clear();
        localStorage.setItem(STORAGE_KEY, String(value));

        const result = StorageAdapter.getHighScore();

        assert.strictEqual(
          result,
          0,
          `getHighScore() should return 0 for negative number "${value}", got ${result}`
        );
      }
    ),
    { numRuns: 100 }
  );
});

test('Feature: snake-game, Property 10: High Score Parsing - floats default to 0', function (t) {
  fc.assert(
    fc.property(
      fc.double({ min: 0.01, max: 1000000, noNaN: true, noDefaultInfinity: true }).filter(function (n) {
        return !Number.isInteger(n);
      }),
      function (value) {
        localStorage.clear();
        localStorage.setItem(STORAGE_KEY, String(value));

        const result = StorageAdapter.getHighScore();

        assert.strictEqual(
          result,
          0,
          `getHighScore() should return 0 for float "${value}", got ${result}`
        );
      }
    ),
    { numRuns: 100 }
  );
});

test('Feature: snake-game, Property 10: High Score Parsing - null (no stored value) defaults to 0', function (t) {
  localStorage.clear();
  // No value stored means getItem returns null

  const result = StorageAdapter.getHighScore();

  assert.strictEqual(
    result,
    0,
    `getHighScore() should return 0 when no value is stored, got ${result}`
  );
});

test('Feature: snake-game, Property 10: High Score Parsing - special invalid strings default to 0', function (t) {
  const invalidValues = ['NaN', 'Infinity', '-Infinity', '', 'undefined', 'null', '  ', '1.5', '-1', '3.14159'];

  for (const value of invalidValues) {
    localStorage.clear();
    localStorage.setItem(STORAGE_KEY, value);

    const result = StorageAdapter.getHighScore();

    assert.strictEqual(
      result,
      0,
      `getHighScore() should return 0 for special invalid string "${value}", got ${result}`
    );
  }
});
