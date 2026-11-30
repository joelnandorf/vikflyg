import test from 'node:test';
import assert from 'node:assert/strict';
import { stickToInput } from '../src/controls.js';

test('centre and small drags are inside the dead zone', () => {
  assert.deepEqual(stickToInput(0, 0, 50), { roll: 0, pitch: 0 });
  assert.deepEqual(stickToInput(4, -4, 50), { roll: 0, pitch: 0 });
});

test('right rolls right, up pulls up, down pushes down, left rolls left', () => {
  assert.ok(stickToInput(40, 0, 50).roll > 0);
  assert.ok(stickToInput(-40, 0, 50).roll < 0);
  assert.ok(stickToInput(0, -40, 50).pitch > 0);
  assert.ok(stickToInput(0, 40, 50).pitch < 0);
});

test('full deflection is 1 and dragging further stays clamped', () => {
  assert.deepEqual(stickToInput(50, -50, 50), { roll: 1, pitch: 1 });
  assert.deepEqual(stickToInput(500, 500, 50), { roll: 1, pitch: -1 });
});

test('response grows smoothly from zero at the dead-zone edge', () => {
  const a = stickToInput(10, 0, 50).roll, b = stickToInput(25, 0, 50).roll, c = stickToInput(40, 0, 50).roll;
  assert.ok(a >= 0 && a < b && b < c && c < 1);
});
