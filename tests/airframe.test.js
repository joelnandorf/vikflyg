import test from 'node:test';
import assert from 'node:assert/strict';
import { airframe, triangulate, shade } from '../src/airframe.js';
import { MODELS } from '../src/models.js';

test('every model has a plane-sized airframe with the nose at +x', () => {
  for (const m of MODELS) {
    const a = airframe(m);
    assert.ok(a.polys.length > 0, m.id);
    assert.ok(a.length > 0.15 && a.length < 0.32, `${m.id} length ${a.length}`);
    assert.ok(a.span > 0.1 && a.span < 0.22, `${m.id} span ${a.span}`);
    assert.ok(a.height > 0.01 && a.height < 0.08, `${m.id} height ${a.height}`);
    // wings are narrow at the nose (+x) and wide at the tail (-x)
    const wing = a.polys.filter(p => p.group.startsWith('wing')).flatMap(p => p.pts);
    const xs = wing.map(p => p[0]);
    const halfSpanAt = (lo, hi) => Math.max(...wing.filter(p => p[0] >= lo && p[0] <= hi).map(p => Math.abs(p[1])));
    const x0 = Math.min(...xs), x1 = Math.max(...xs);
    assert.ok(halfSpanAt(x0, x0 + 0.02) > halfSpanAt(x1 - 0.02, x1) + 0.03, `${m.id}: nose should be at +x`);
  }
});

test('the airframe is left/right symmetric and wings are above the keel', () => {
  for (const m of MODELS) {
    const { polys } = airframe(m);
    const ys = polys.flatMap(p => p.pts.map(q => q[1]));
    assert.ok(Math.abs(Math.min(...ys) + Math.max(...ys)) < 1e-6, m.id);
    const wingZ = polys.filter(p => p.group.startsWith('wing')).flatMap(p => p.pts.map(q => q[2]));
    const keelZ = polys.filter(p => p.group.startsWith('keel')).flatMap(p => p.pts.map(q => q[2]));
    assert.ok(Math.min(...wingZ) >= -1e-9 && Math.max(...keelZ) <= 1e-9, m.id);
  }
});

test('normals are unit length', () => {
  for (const { normal } of airframe(MODELS[0]).polys) assert.ok(Math.abs(Math.hypot(...normal) - 1) < 1e-9);
});

test('triangulate makes a fan', () => {
  const t = triangulate([[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]]);
  assert.equal(t.positions.length, 12);
  assert.deepEqual(t.indices, [0, 1, 2, 0, 2, 3]);
});

test('shade is brightest facing the light, two-sided, and bounded', () => {
  const up = [0, 0, 1];
  assert.equal(shade(up, up), 1);
  assert.equal(shade([0, 0, -1], up), 1);
  assert.ok(Math.abs(shade([1, 0, 0], up) - 0.4) < 1e-9);
});
