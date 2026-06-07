const { test, beforeEach } = require('node:test');
const assert = require('node:assert');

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

// =============================================================================
// Unit Tests for StorageAdapter.getHighScore()
// =============================================================================

test('getHighScore returns 0 when no value is stored', () => {
  localStorage.clear();
  assert.strictEqual(StorageAdapter.getHighScore(), 0);
});

test('getHighScore returns valid non-negative integer', () => {
  localStorage.clear();
  localStorage.setItem(STORAGE_KEY, '42');
  assert.strictEqual(StorageAdapter.getHighScore(), 42);
});

test('getHighScore returns 0 for non-numeric string', () => {
  localStorage.clear();
  localStorage.setItem(STORAGE_KEY, 'abc');
  assert.strictEqual(StorageAdapter.getHighScore(), 0);
});

test('getHighScore returns 0 for negative number', () => {
  localStorage.clear();
  localStorage.setItem(STORAGE_KEY, '-5');
  assert.strictEqual(StorageAdapter.getHighScore(), 0);
});

test('getHighScore returns 0 for float value', () => {
  localStorage.clear();
  localStorage.setItem(STORAGE_KEY, '3.7');
  assert.strictEqual(StorageAdapter.getHighScore(), 0);
});

test('getHighScore returns 0 for empty string', () => {
  localStorage.clear();
  localStorage.setItem(STORAGE_KEY, '');
  assert.strictEqual(StorageAdapter.getHighScore(), 0);
});

test('getHighScore returns 0 for NaN string', () => {
  localStorage.clear();
  localStorage.setItem(STORAGE_KEY, 'NaN');
  assert.strictEqual(StorageAdapter.getHighScore(), 0);
});

test('getHighScore returns 0 for Infinity string', () => {
  localStorage.clear();
  localStorage.setItem(STORAGE_KEY, 'Infinity');
  assert.strictEqual(StorageAdapter.getHighScore(), 0);
});

test('getHighScore returns 0 when localStorage throws', () => {
  const originalGetItem = localStorage.getItem;
  localStorage.getItem = () => { throw new Error('SecurityError'); };
  assert.strictEqual(StorageAdapter.getHighScore(), 0);
  localStorage.getItem = originalGetItem;
});

test('getHighScore returns 0 for zero value', () => {
  localStorage.clear();
  localStorage.setItem(STORAGE_KEY, '0');
  assert.strictEqual(StorageAdapter.getHighScore(), 0);
});

test('getHighScore returns correct value for large integer', () => {
  localStorage.clear();
  localStorage.setItem(STORAGE_KEY, '397');
  assert.strictEqual(StorageAdapter.getHighScore(), 397);
});

// =============================================================================
// Unit Tests for StorageAdapter.setHighScore()
// =============================================================================

test('setHighScore stores value as string', () => {
  localStorage.clear();
  StorageAdapter.setHighScore(25);
  assert.strictEqual(localStorage.getItem(STORAGE_KEY), '25');
});

test('setHighScore overwrites existing value', () => {
  localStorage.clear();
  localStorage.setItem(STORAGE_KEY, '10');
  StorageAdapter.setHighScore(50);
  assert.strictEqual(localStorage.getItem(STORAGE_KEY), '50');
});

test('setHighScore silently fails on quota error', () => {
  const originalSetItem = localStorage.setItem;
  localStorage.setItem = () => { throw new Error('QuotaExceededError'); };
  // Should not throw
  assert.doesNotThrow(() => StorageAdapter.setHighScore(100));
  localStorage.setItem = originalSetItem;
});

test('setHighScore silently fails when localStorage unavailable', () => {
  const originalSetItem = localStorage.setItem;
  localStorage.setItem = () => { throw new Error('SecurityError'); };
  assert.doesNotThrow(() => StorageAdapter.setHighScore(50));
  localStorage.setItem = originalSetItem;
});
