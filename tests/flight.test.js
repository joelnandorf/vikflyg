import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PLANE, launch, step, trim } from '../src/flight.js';

const DT = 1 / 120;
const fly = (s, input, seconds, opts) => {
  for (let i = 0; i < seconds / DT && !s.landed; i++) s = step(s, input, DT, opts);
  return s;
};
const dist = s => Math.hypot(s.x, s.y);

test('trim speed and glide ratio are paper-plane plausible', () => {
  const { speed, glideRatio } = trim();
  assert.ok(speed > 2 && speed < 8, `speed ${speed}`);
  assert.ok(glideRatio > 3 && glideRatio < 10, `glide ratio ${glideRatio}`);
});

test('a thrown plane descends and lands, never gaining energy forever', () => {
  const end = fly(launch({ z: 100, speed: 8, psi: 0 }), {}, 600);
  assert.ok(end.landed);
  assert.equal(end.z, 0);
  assert.ok(end.y > 100, 'flew north from a 100 m launch');
});

test('glide distance is about glide ratio times height (loose bounds)', () => {
  const { speed, glideRatio } = trim();
  const end = fly(launch({ z: 100, speed, gamma: 0 }), {}, 600);
  assert.ok(dist(end) > glideRatio * 100 * 0.6 && dist(end) < glideRatio * 100 * 1.6, `dist ${dist(end)}`);
});

test('roll input turns the plane, in the right direction', () => {
  const right = fly(launch({ z: 200, psi: 0 }), { roll: 1 }, 5);
  const left = fly(launch({ z: 200, psi: 0 }), { roll: -1 }, 5);
  assert.ok(right.psi > 0.3, `right ${right.psi}`);
  assert.ok(left.psi < -0.3, `left ${left.psi}`);
});

test('pulling up flies slower than pushing down', () => {
  const up = fly(launch({ z: 300, speed: 6 }), { pitch: 1 }, 2);
  const down = fly(launch({ z: 300, speed: 6 }), { pitch: -1 }, 2);
  assert.ok(up.v < down.v);
});

test('wind carries the plane downwind', () => {
  const calm = fly(launch({ z: 50 }), {}, 600);
  const windy = fly(launch({ z: 50 }), {}, 600, { wind: { x: 3, y: 0 } });
  assert.ok(windy.x > calm.x + 5);
});

test('landing uses the ground height and stops the simulation', () => {
  const end = fly(launch({ z: 100 }), {}, 600, { ground: 90 });
  assert.ok(end.landed);
  assert.equal(end.z, 90);
  assert.equal(step(end, {}, DT), end);
});

test('step does not mutate its input', () => {
  const s = launch({ z: 10 });
  const copy = { ...s };
  step(s, { roll: 1 }, DT);
  assert.deepEqual(s, copy);
});

test('default plane is not mutated by tests', () => {
  assert.equal(DEFAULT_PLANE.mass, 0.005);
});
