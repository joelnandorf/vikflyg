import test from 'node:test';
import assert from 'node:assert/strict';
import { MODES, scoreFlight, targetXY, recordBest, bestKey } from '../src/score.js';
import { PLACES } from '../src/places.js';
import { DEFAULT_PLANE, trim } from '../src/flight.js';
import { FLIGHT } from '../src/flightModels.js';

const place = { target: { bearing: 90, dist: 100, r: 10 } };

test('distance and airtime scores come from the final state', () => {
  assert.equal(scoreFlight('distance', { x: 30, y: 40, t: 9 }, place).value, 50);
  assert.equal(scoreFlight('airtime', { x: 0, y: 0, t: 12.34 }, place).value, 12.3);
});

test('target bearing is clockwise from north', () => {
  const e = targetXY({ bearing: 90, dist: 100 });
  assert.ok(Math.abs(e.x - 100) < 1e-9 && Math.abs(e.y) < 1e-9);
  const n = targetXY({ bearing: 0, dist: 100 });
  assert.ok(Math.abs(n.y - 100) < 1e-9 && Math.abs(n.x) < 1e-9);
});

test('target score: 100 in the centre, a hit inside the radius, 0 far away', () => {
  const centre = scoreFlight('target', { x: 100, y: 0, t: 5 }, place);
  assert.ok(centre.value === 100 && centre.hit);
  const edge = scoreFlight('target', { x: 100, y: 10, t: 5 }, place);
  assert.ok(edge.hit && edge.value < 100 && edge.value > 90);
  const near = scoreFlight('target', { x: 100, y: 30, t: 5 }, place);
  assert.ok(!near.hit && near.value < edge.value);
  assert.equal(scoreFlight('target', { x: -400, y: 0, t: 5 }, place).value, 0);
});

test('unknown mode is an error', () => {
  assert.throws(() => scoreFlight('nope', { x: 0, y: 0, t: 0 }, place));
  assert.equal(MODES.length, 3);
});

test('recordBest keeps the higher score and reports new records', () => {
  const store = {};
  const k = bestKey('eiffel', 'pilen', 'distance');
  assert.deepEqual(recordBest(store, k, 100), { best: 100, isNew: true });
  assert.deepEqual(recordBest(store, k, 80), { best: 100, isNew: false });
  assert.deepEqual(recordBest(store, k, 120), { best: 120, isNew: true });
  assert.equal(recordBest(store, bestKey('eiffel', 'pilen', 'airtime'), 0).isNew, true);
});

test('places are valid and every target is reachable by the best glider', () => {
  const ids = new Set();
  const best = trim({ ...DEFAULT_PLANE, ...FLIGHT.nakamura.plane }).glideRatio;
  for (const p of PLACES) {
    assert.ok(!ids.has(p.id), `duplicate ${p.id}`);
    ids.add(p.id);
    assert.ok(Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180 && p.height > 0, p.id);
    assert.ok(p.target.r > 0 && p.target.dist > p.target.r * 2, `${p.id} target too small/close`);
    assert.ok(p.target.dist <= best * p.height * 0.8, `${p.id} target ${p.target.dist} m out of reach (${Math.round(best * p.height)} m calm glide)`);
  }
});
