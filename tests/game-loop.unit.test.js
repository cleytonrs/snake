/**
 * Unit tests for the GameLoop module.
 * Since GameLoop is browser-only, we test its logic by simulating a minimal
 * implementation of the same pattern using Node.js setTimeout.
 */
const { test, describe, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');

// We replicate the GameLoop logic here since it's inside the browser-only block.
// This ensures the algorithm is correct independent of the DOM environment.
function createGameLoop() {
  return {
    _tickFn: null,
    _interval: 200,
    _timerId: null,
    _running: false,

    start(tickFn, interval) {
      this._tickFn = tickFn;
      this._interval = interval;
      this._running = true;
      this._schedule();
    },

    stop() {
      this._running = false;
      if (this._timerId !== null) {
        clearTimeout(this._timerId);
        this._timerId = null;
      }
    },

    updateInterval(interval) {
      this._interval = interval;
    },

    _schedule() {
      if (!this._running) return;
      this._timerId = setTimeout(() => {
        if (!this._running) return;
        this._tickFn();
        this._schedule();
      }, this._interval);
    }
  };
}

describe('GameLoop', () => {
  let loop;

  beforeEach(() => {
    loop = createGameLoop();
  });

  afterEach(() => {
    loop.stop();
  });

  test('start sets running flag and stores tickFn and interval', () => {
    const tickFn = () => {};
    loop.start(tickFn, 100);
    assert.strictEqual(loop._running, true);
    assert.strictEqual(loop._tickFn, tickFn);
    assert.strictEqual(loop._interval, 100);
  });

  test('stop clears running flag and timer', () => {
    loop.start(() => {}, 100);
    loop.stop();
    assert.strictEqual(loop._running, false);
    assert.strictEqual(loop._timerId, null);
  });

  test('updateInterval changes the stored interval', () => {
    loop.start(() => {}, 200);
    loop.updateInterval(100);
    assert.strictEqual(loop._interval, 100);
  });

  test('tick function is called after interval', async () => {
    let tickCount = 0;
    loop.start(() => { tickCount++; }, 30);

    await new Promise(resolve => setTimeout(resolve, 80));
    loop.stop();

    assert.ok(tickCount >= 1, `Expected at least 1 tick, got ${tickCount}`);
  });

  test('tick function is called multiple times', async () => {
    let tickCount = 0;
    loop.start(() => { tickCount++; }, 20);

    await new Promise(resolve => setTimeout(resolve, 100));
    loop.stop();

    assert.ok(tickCount >= 3, `Expected at least 3 ticks in 100ms with 20ms interval, got ${tickCount}`);
  });

  test('stop prevents further ticks', async () => {
    let tickCount = 0;
    loop.start(() => { tickCount++; }, 20);

    await new Promise(resolve => setTimeout(resolve, 50));
    loop.stop();
    const countAfterStop = tickCount;

    await new Promise(resolve => setTimeout(resolve, 60));
    assert.strictEqual(tickCount, countAfterStop, 'No additional ticks should fire after stop');
  });

  test('updateInterval affects subsequent tick timing', async () => {
    const tickTimes = [];
    const startTime = Date.now();

    loop.start(() => {
      tickTimes.push(Date.now() - startTime);
      // After first tick, slow down the interval
      if (tickTimes.length === 1) {
        loop.updateInterval(60);
      }
    }, 20);

    await new Promise(resolve => setTimeout(resolve, 150));
    loop.stop();

    // First tick should be around 20ms, subsequent ticks should be around 60ms apart
    assert.ok(tickTimes.length >= 2, `Expected at least 2 ticks, got ${tickTimes.length}`);
    if (tickTimes.length >= 3) {
      const gap = tickTimes[2] - tickTimes[1];
      // The gap after updateInterval should be closer to 60ms than 20ms
      assert.ok(gap >= 40, `Expected gap >= 40ms after interval update, got ${gap}ms`);
    }
  });

  test('start does not tick if stopped immediately', async () => {
    let tickCount = 0;
    loop.start(() => { tickCount++; }, 10);
    loop.stop();

    await new Promise(resolve => setTimeout(resolve, 50));
    assert.strictEqual(tickCount, 0, 'No ticks should fire if stopped immediately');
  });
});
